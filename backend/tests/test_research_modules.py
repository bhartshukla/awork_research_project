import json

import httpx
import pytest
from fastapi.testclient import TestClient

from app.api.routes.open_text import parse_open_text
from app.core.config import Settings
from app.core.errors import AppError
from app.main import create_app
from app.services.datasets import zenodo


def settings(**kwargs):
    return Settings("AWORK.RE", "test", "development", ("http://localhost:5173",),
                    provider_max_retries=0, **kwargs)


@pytest.mark.parametrize(("restriction", "status", "has_files"), [
    ("open", "open", True),
    ("restricted", "restricted", False),
    (None, "unknown", False),
])
def test_dataset_files_require_explicit_open_access(restriction, status, has_files):
    dataset = zenodo({
        "id": 42,
        "metadata": {"title": "Survey data", "access_right": restriction, "license": {"id": "cc-by-4.0"},
                     "description": "Sample size: 140<br>Data type: Survey observations"},
        "files": [{"links": {"content": "https://zenodo.org/records/42/files/data.csv"}},
                  {"links": {"content": "https://user:secret@example.org/data.csv"}},
                  {"links": {"content": "javascript:alert(1)"}}],
    })
    assert dataset is not None
    assert dataset.access_status == status
    assert dataset.download_urls == (["https://zenodo.org/records/42/files/data.csv"] if has_files else [])
    assert dataset.documented_fields == {"sample_size": "140", "data_type": "Survey observations"}


def test_dataset_contracts_preserve_healthy_results_and_pagination():
    requests = []

    def upstream(request):
        requests.append(request)
        host = request.url.host
        if host == "zenodo.org":
            return httpx.Response(429)
        if host == "api.figshare.com":
            assert json.loads(request.content)["page"] == 2
            return httpx.Response(200, json=[
                {"id": 70, "title": "Crop yield measurements", "defined_type_name": "dataset",
                 "url_public_html": "https://figshare.com/articles/dataset/crop/70",
                 "doi": "10.1000/example"},
                {"id": 71, "title": "A paper", "defined_type_name": "journal contribution",
                 "url_public_html": "https://figshare.com/articles/71"},
            ])
        if host == "dataverse.harvard.edu":
            assert request.url.params["start"] == "10"
            return httpx.Response(200, json={"data": {"items": [{
                "name": "Crop yield measurements", "global_id": "doi:10.1000/example",
                "url": "https://dataverse.harvard.edu/dataset.xhtml?persistentId=doi:10.1000/example",
            }]}})
        if host == "huggingface.co":
            return httpx.Response(200, json=[{"id": f"example/crop-yield-{index}", "tags": ["license:cc-by-4.0"]}
                                             for index in range(12)])
        if host == "api.datacite.org":
            assert request.url.params["page[number]"] == "2"
            assert "types.resourceTypeGeneral:Dataset" in request.url.params["query"]
            return httpx.Response(200, json={"data": []})
        raise AssertionError(f"Unexpected upstream {host}")

    app = create_app(settings(), transport=httpx.MockTransport(upstream))
    with TestClient(app) as client:
        response = client.post("/api/v1/datasets/search", json={"topic": "crop yield", "page": 2})
    assert response.status_code == 200
    result = response.json()
    statuses = {item["repository"]: item["status"] for item in result["statuses"]}
    assert statuses == {"Zenodo": "rate_limited", "Figshare": "ok", "Harvard Dataverse": "ok",
                        "Hugging Face": "ok", "DataCite": "ok", "Kaggle": "not_configured"}
    assert len(requests) == 5
    assert len(result["datasets"]) == 3
    assert "crop yield" in result["datasets"][0]["matchedTerms"]
    assert result["datasets"][0]["topicMatch"] is True
    assert any(item["license"] == "cc-by-4.0" for item in result["datasets"])


def test_catalog_retains_first_response_and_reports_supplemental_failure():
    calls = 0

    def upstream(request):
        nonlocal calls
        if request.url.host != "api.figshare.com":
            return httpx.Response(503)
        calls += 1
        if calls == 2:
            return httpx.Response(503, headers={"Retry-After": "45"})
        return httpx.Response(200, json=[{
            "id": 81, "title": "Public transit accessibility", "defined_type_name": "dataset",
            "url_public_html": "https://figshare.com/articles/dataset/transit/81",
        }])

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        response = client.post("/api/v1/datasets/search", json={"topic": "public transit accessibility for wheelchair users"})
    assert response.status_code == 200
    result = response.json()
    status = next(item for item in result["statuses"] if item["repository"] == "Figshare")
    assert status["status"] == "partial"
    assert status["errorCode"] == "upstream_unavailable"
    assert status["retryAfterSeconds"] == 45
    assert status["requestCount"] == status["attempts"] == 2
    assert len(status["queriesExecuted"]) == 2
    assert status["finishedAt"] and status["durationMs"] >= 0
    assert [row["name"] for row in result["datasets"]] == ["Public transit accessibility"]


def test_figshare_search_pages_and_public_detail_use_their_own_response_schemas():
    calls = []
    article = {
        "id": 31812172, "title": "Climate cold-day observations", "defined_type": 3,
        "defined_type_name": "dataset", "doi": "10.6084/m9.figshare.31812172.v5",
        "url_public_html": "https://figshare.com/articles/dataset/Climate_observations/31812172",
        "published_date": "2027-01-01T01:52:18Z",
    }
    detail = {
        **article, "description": "<p>Variables: daily cold-day indices</p>",
        "license": {"value": 1, "name": "CC BY 4.0", "url": "https://creativecommons.org/licenses/by/4.0/"},
        "is_public": True, "is_metadata_record": False, "is_embargoed": False, "is_confidential": False,
        "files": [
            {"id": 73194838, "name": "CDD_1950_2025.nc", "size": 55545175, "is_link_only": False,
             "download_url": "https://ndownloader.figshare.com/files/73194838"},
            {"id": 73194856, "name": "README.txt", "size": 24, "is_link_only": False,
             "download_url": "https://ndownloader.figshare.com/files/73194856"},
            {"id": 9, "name": "External link", "size": 0, "is_link_only": True,
             "download_url": "https://example.org/linked-data"},
        ],
    }

    def upstream(request):
        if request.url.host != "api.figshare.com":
            return httpx.Response(503)
        if request.method == "POST":
            page = json.loads(request.content)["page"]
            calls.append(page)
            return httpx.Response(200, json=[article] if page == 1 else [])
        calls.append(request.url.path)
        return httpx.Response(200, json=detail)

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        first = client.post("/api/v1/datasets/search", json={"topic": "climate", "page": 1}).json()
        second = client.post("/api/v1/datasets/search", json={"topic": "climate", "page": 2}).json()
        assert calls == [1, 2]
        assert first["datasets"][0]["description"] is None
        assert first["datasets"][0]["license"] is None
        assert second["datasets"] == []
        for _ in range(2):
            response = client.get("/api/v1/datasets/figshare/31812172")
            assert response.status_code == 200

    assert calls == [1, 2, "/v2/articles/31812172"]
    dataset = response.json()
    assert dataset["name"] == article["title"] and dataset["doi"] == article["doi"]
    assert dataset["sourceUrl"] == article["url_public_html"] and dataset["publishedAt"] == article["published_date"]
    assert dataset["description"] == "Variables: daily cold-day indices"
    assert dataset["license"] == "CC BY 4.0"
    assert dataset["sizeBytes"] == 55545199 and dataset["formats"] == ["nc", "txt"]
    assert dataset["downloadUrls"] == [file["download_url"] for file in detail["files"][:2]]


@pytest.mark.parametrize(("status", "body", "expected"), [
    (200, {"id": 3, "title": "Dataset", "defined_type": 3,
           "url_public_html": "https://figshare.com/articles/dataset/Sample/3", "is_public": True,
           "is_embargoed": True, "license": {"name": None}, "files": [{"name": "data.csv"}]}, 200),
    (200, {"id": 4, "title": "Different dataset"}, 502),
    (429, {}, 429),
])
def test_figshare_detail_retains_unknown_metadata_and_reports_upstream_failures(status, body, expected):
    def upstream(request):
        return httpx.Response(status, json=body, headers={"Retry-After": "20"} if status == 429 else {})

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        response = client.get("/api/v1/datasets/figshare/3")
    assert response.status_code == expected
    if expected == 200:
        data = response.json()
        assert data["description"] is data["license"] is data["sizeBytes"] is None
        assert data["accessStatus"] == "embargoed" and data["downloadUrls"] == []
    if expected == 429:
        assert response.headers["Retry-After"] == "20"


def test_figshare_details_retry_after_a_mismatched_record():
    calls = 0

    def upstream(request):
        nonlocal calls
        calls += 1
        return httpx.Response(200, json={
            "id": 99 if calls == 1 else 3, "title": "Dataset", "defined_type": 3,
            "url_public_html": "https://figshare.com/articles/dataset/Sample/3",
        })

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        assert client.get("/api/v1/datasets/figshare/3").status_code == 502
        assert client.get("/api/v1/datasets/figshare/3").json()["id"] == "Figshare:3"
    assert calls == 2


def test_kaggle_uses_server_token_and_official_record_url():
    def upstream(request):
        if request.url.host == "www.kaggle.com":
            assert request.headers["Authorization"] == "Bearer provider-token"
            return httpx.Response(200, json=[{"ref": "author/crop-yield", "title": "Crop yield dataset",
                                             "licenseName": "CC0", "totalBytes": 1024}])
        return httpx.Response(503)

    with TestClient(create_app(settings(kaggle_api_token="provider-token"), transport=httpx.MockTransport(upstream))) as client:
        result = client.post("/api/v1/datasets/search", json={"topic": "crop yield"}).json()
    assert result["datasets"][0]["sourceUrl"] == "https://www.kaggle.com/datasets/author/crop-yield"
    assert result["datasets"][0]["sizeBytes"] == 1024
    assert "provider-token" not in json.dumps(result)


def test_dataset_compact_search_retains_close_matches_and_groups_versions():
    queries = []

    def upstream(request):
        if request.url.host != "api.datacite.org":
            return httpx.Response(503)
        query = request.url.params["query"]
        queries.append(query)
        if len(queries) == 1:
            return httpx.Response(200, json={"data": [{"attributes": {
                "doi": "10.1000/incidental", "types": {"resourceTypeGeneral": "Dataset"},
                "titles": [{"title": "Medical equipment survey"}],
                "descriptions": [{"description": "See the unrelated solar panel recycling study."}],
            }}]})
        title = "Measured material recovery from <i>photovoltaic modules</i>"
        return httpx.Response(200, json={"data": [
            {"attributes": {"doi": doi, "types": {"resourceTypeGeneral": "Dataset"},
                            "titles": [{"title": title}]}}
            for doi in ("10.17632/sample", "10.17632/sample.1")
        ]})

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        result = client.post("/api/v1/datasets/search", json={"topic": "Solar panel recycling methods"}).json()
    assert len(queries) == 2
    assert "solar panel recycling" in queries[0] and "methods" not in queries[0]
    close = [dataset for dataset in result["datasets"] if dataset["topicMatch"]]
    assert len(close) == 1
    assert close[0]["name"] == "Measured material recovery from photovoltaic modules"
    assert close[0]["sourceUrl"].startswith("https://doi.org/10.17632/sample")


def test_dataset_reports_malformed_catalog_response_while_keeping_other_records():
    def upstream(request):
        if request.url.host == "api.datacite.org":
            return httpx.Response(200, json={"message": "Maintenance"})
        if request.url.host == "api.figshare.com":
            return httpx.Response(200, json=[{
                "id": 10, "title": "Crop yield data", "defined_type_name": "dataset",
                "url_public_html": "https://figshare.com/articles/dataset/crop/10",
            }])
        return httpx.Response(503)

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        result = client.post("/api/v1/datasets/search", json={"topic": "crop yield"}).json()
    assert next(status for status in result["statuses"] if status["repository"] == "DataCite")["status"] == "error"
    assert [record["name"] for record in result["datasets"]] == ["Crop yield data"]


def test_close_dataset_match_requires_every_subject_facet():
    def upstream(request):
        if request.url.host != "api.figshare.com":
            return httpx.Response(503)
        return httpx.Response(200, json=[
            {"id": 10, "title": "Public transit accessibility for users", "defined_type_name": "dataset",
             "url_public_html": "https://figshare.com/articles/dataset/transit/10"},
            {"id": 11, "title": "Public transit accessibility for wheelchair users", "defined_type_name": "dataset",
             "url_public_html": "https://figshare.com/articles/dataset/accessibility/11"},
            {"id": 12, "title": "Wheelchair material fatigue", "defined_type_name": "dataset",
             "url_public_html": "https://figshare.com/articles/dataset/fatigue/12"},
        ])

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        records = client.post("/api/v1/datasets/search", json={"topic": "Public transit accessibility for wheelchair users"}).json()["datasets"]
    assert [record["topicMatch"] for record in records] == [True, False]
    assert records[1]["missingTopicTerms"] == ["wheelchair users"]


def test_dataset_accepts_equivalent_subject_phrases_without_dropping_facets():
    def upstream(request):
        if request.url.host != "api.figshare.com":
            return httpx.Response(503)
        return httpx.Response(200, json=[
            {"id": 20, "title": "Adolescent sleep and school start time survey", "defined_type_name": "dataset",
             "url_public_html": "https://figshare.com/articles/dataset/sleep/20"},
            {"id": 21, "title": "School schedule and classroom attendance", "defined_type_name": "dataset",
             "url_public_html": "https://figshare.com/articles/dataset/attendance/21"},
        ])

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        records = client.post("/api/v1/datasets/search", json={"topic": "School start times and student sleep"}).json()["datasets"]
    assert [record["topicMatch"] for record in records] == [True, False]
    assert records[1]["missingTopicTerms"] == ["student sleep"]


def test_device_benchmark_needs_evidence_that_small_models_were_tested():
    def upstream(request):
        if request.url.host != "api.figshare.com":
            return httpx.Response(503)
        return httpx.Response(200, json=[
            {"id": 31, "title": "Local language models benchmark on edge devices", "defined_type_name": "dataset",
             "description": "Includes inference latency and power measurements for Qwen3:0.6B.",
             "url_public_html": "https://figshare.com/articles/dataset/benchmark/31"},
            {"id": 32, "title": "Local language models benchmark on edge devices", "defined_type_name": "dataset",
             "description": "Includes inference latency and power measurements for a model with 8.3B parameters.",
             "url_public_html": "https://figshare.com/articles/dataset/benchmark/32"},
        ])

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        results = client.post("/api/v1/datasets/search", json={
            "topic": "Small language models on edge devices",
        }).json()["datasets"]
    assert [(dataset["id"], dataset["topicMatch"]) for dataset in results] == [
        ("Figshare:31", True), ("Figshare:32", False),
    ]


def test_datasets_with_a_declared_version_family_use_one_catalog_slot():
    def upstream(request):
        if request.url.host == "zenodo.org":
            return httpx.Response(200, json={"hits": {"hits": [{
                "id": 101, "conceptdoi": "10.5281/zenodo.100",
                "metadata": {"title": "Crop yield measurements", "doi": "10.5281/zenodo.101"},
                "updated": "2026-01-01T00:00:00Z",
            }]}})
        if request.url.host == "api.datacite.org":
            return httpx.Response(200, json={"data": [{"attributes": {
                "doi": "10.5281/zenodo.102", "titles": [{"title": "Crop yield measurements"}],
                "types": {"resourceTypeGeneral": "Dataset"}, "updated": "2026-02-01T00:00:00Z",
                "relatedIdentifiers": [{"relatedIdentifier": "10.5281/zenodo.100",
                                        "relatedIdentifierType": "DOI", "relationType": "IsVersionOf"}],
            }}]})
        return httpx.Response(503)

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        records = client.post("/api/v1/datasets/search", json={"topic": "crop yield"}).json()["datasets"]
    assert [record["doi"] for record in records] == ["10.5281/zenodo.102"]
    assert records[0]["versionFamily"] == "10.5281/zenodo.100"


def test_dataset_fallback_queries_combined_facets_and_their_aliases():
    queries = []

    def upstream(request):
        if request.url.host != "api.datacite.org":
            return httpx.Response(503)
        query = request.url.params["query"]
        queries.append(query)
        if '"school start time"' not in query or '"adolescent sleep"' not in query:
            return httpx.Response(200, json={"data": []})
        return httpx.Response(200, json={"data": [{"attributes": {
            "doi": "10.1000/sleep", "titles": [{"title": "Adolescent sleep and school start time"}],
            "types": {"resourceTypeGeneral": "Dataset"},
        }}]})

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        result = client.post("/api/v1/datasets/search", json={"topic": "School start times and student sleep"}).json()
    assert len(queries) == 2
    assert '"school schedule") AND ("student sleep"' in queries[1]
    assert result["datasets"][0]["topicMatch"] is True


ARTICLE = b"""<article xmlns:xlink="http://www.w3.org/1999/xlink">
<front><article-meta><article-id pub-id-type="pmc">123</article-id>
<permissions><license><license-p><ext-link xlink:href="https://creativecommons.org/licenses/by/4.0/">
license</ext-link></license-p></license></permissions></article-meta></front>
<body><sec><title>Limitations</title><p>This study had a small sample of field observations.</p></sec></body>
</article>"""


def test_open_text_requires_matching_identity_and_supported_license():
    parsed = parse_open_text("PMC123", ARTICLE)
    assert parsed.sections[0].title == "Limitations"
    assert parsed.license_url == "https://creativecommons.org/licenses/by/4.0/"
    with pytest.raises(AppError, match="identity"):
        parse_open_text("PMC124", ARTICLE)
    with pytest.raises(AppError, match="license"):
        parse_open_text("PMC123", ARTICLE.replace(b"/by/", b"/by-nc/"))
    with pytest.raises(AppError, match="safely"):
        parse_open_text("PMC123", b'<!ENTITY x "unsafe">' + ARTICLE)


def test_late_limitations_survive_the_open_text_section_budget():
    earlier = b"<sec><title>Methods</title><p>Samples were evaluated across sites.</p></sec>" * 22
    parsed = parse_open_text("PMC123", ARTICLE.replace(b"<body>", b"<body>" + earlier))
    assert len(parsed.sections) == 20
    assert parsed.sections[0].title == "Limitations"
    assert "small sample" in parsed.sections[0].text


def test_licensed_excerpt_budget_preserves_late_methods_and_results():
    background = b"<sec><title>Background</title><p>Earlier work discusses the general context.</p></sec>" * 22
    research = (b"<sec><title>Evaluation protocol</title><p>We used a held out test split.</p></sec>"
                b"<sec><title>Results</title><p>The reported accuracy was 91 percent.</p></sec>")
    parsed = parse_open_text("PMC123", ARTICLE.replace(b"<body>", b"<body>" + background + research))
    by_title = {section.title: section.text for section in parsed.sections}
    assert len(parsed.sections) <= 20
    assert parsed.sections[0].title == "Limitations"
    assert by_title["Evaluation protocol"] == "We used a held out test split."
    assert by_title["Results"] == "The reported accuracy was 91 percent."


def test_open_text_uses_licensed_pubmed_central_and_falls_back_to_europe_pmc():
    wrapped = (b'<OAI-PMH xmlns="http://www.openarchives.org/OAI/2.0/">'
               b'<GetRecord><record><metadata>' + ARTICLE + b'</metadata></record></GetRecord></OAI-PMH>')
    visited = []

    def upstream(request):
        visited.append(request.url.host)
        if request.url.host == "pmc.ncbi.nlm.nih.gov":
            assert request.url.params["identifier"] == "oai:pubmedcentral.nih.gov:123"
            assert request.url.params["metadataPrefix"] == "pmc"
            return httpx.Response(200, content=wrapped) if len(visited) == 1 else httpx.Response(503)
        assert request.url.path.endswith("/PMC123/fullTextXML")
        return httpx.Response(200, content=ARTICLE)

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        first = client.get("/api/v1/papers/open-text/PMC123")
        second = client.get("/api/v1/papers/open-text/PMC123")
    assert first.status_code == second.status_code == 200
    assert first.json()["sourceUrl"] == "https://pmc.ncbi.nlm.nih.gov/articles/PMC123/"
    assert second.json()["sourceUrl"] == "https://europepmc.org/articles/PMC123"
    assert first.json()["sections"] == second.json()["sections"]


def test_model_output_cannot_insert_text_or_unlisted_ids():
    answers = iter(["2 1 2", "9 invented citation"])

    def upstream(request):
        assert request.url.path == "/v1/chat/completions"
        return httpx.Response(200, json={"choices": [{"message": {"content": next(answers)}}]})

    app = create_app(settings(assistant_url="https://model.example/v1/chat/completions", assistant_model="model"),
                     transport=httpx.MockTransport(upstream))
    body = {"question": "Compare methods", "citations": [
        {"id": "source-a", "excerpt": "Source A summary."}, {"id": "source-b", "excerpt": "Source B summary."},
    ]}
    with TestClient(app) as client:
        assert client.post("/api/v1/assistant/evidence", json=body).json() == {
            "citationIds": ["source-b", "source-a"], "status": "ranked"}
        assert client.post("/api/v1/assistant/evidence", json=body).json() == {
            "citationIds": [], "status": "no_match"}


def test_request_limit_rejects_large_payloads_before_provider_calls():
    def upstream(_request):
        raise AssertionError("Upstream should not be called")

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        response = client.post("/api/v1/datasets/search", json={"topic": "x" * 33000})
    assert response.status_code == 413
    assert response.json()["error"]["code"] == "request_too_large"
    assert response.json()["error"]["requestId"] == response.headers["x-request-id"]


def test_datacite_does_not_treat_open_access_as_a_license():
    from app.services.datasets import datacite

    attributes = {"doi": "10.1000/example", "titles": [{"title": "Dataset"}],
                  "types": {"resourceTypeGeneral": "Dataset"},
                  "rightsList": [{"rights": "Open access", "rightsIdentifier": "openAccess"}]}
    item = datacite({"attributes": attributes})
    assert item is not None
    assert item.license is None
    assert item.restrictions == "Open access"
    assert item.source_url == "https://doi.org/10.1000/example"
    assert datacite({"attributes": {**attributes, "url": "https://[broken"}}) is None


def test_ollama_uses_structured_output_and_rejects_invented_indexes():
    body = {"question": "Which paper reports a limitation?", "citations": [
        {"id": "paper-a", "excerpt": "The sample covered a single city."},
        {"id": "paper-b", "excerpt": "The study used a survey."},
    ]}
    choices = iter(['{"indexes":[1]}', '{"indexes":[7]}', '{"indexes":["1"]}'])

    def upstream(request):
        if request.url.path == "/api/tags":
            return httpx.Response(200, json={"models": [{"name": "qwen3:4b-instruct"}]})
        assert request.url.path == "/api/chat"
        payload = json.loads(request.content)
        assert payload["format"]["properties"]["indexes"]["maxItems"] == 4
        assert payload["stream"] is False
        return httpx.Response(200, json={"message": {"content": next(choices), "thinking": "private"}})

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        assert client.get("/api/v1/assistant/status").json()["available"] is True
        assert client.post("/api/v1/assistant/evidence", json=body).json() == {
            "citationIds": ["paper-a"], "status": "ranked"}
        assert client.post("/api/v1/assistant/evidence", json=body).json()["citationIds"] == []
        assert client.post("/api/v1/assistant/evidence", json=body).json()["citationIds"] == []


def test_ollama_study_questions_require_two_distinct_supplied_studies():
    body = {"topic": "Urban canopy and summer temperatures", "citations": [
        {"id": "a1", "study": "a", "title": "Street trees", "excerpt": "We measured air temperature near street trees."},
        {"id": "a2", "study": "a", "title": "Street trees", "excerpt": "The sensors were all on residential roads."},
        {"id": "b1", "study": "b", "title": "Tree canopy", "excerpt": "We measured surface temperature from satellite imagery."},
    ]}
    drafts = iter([
        [{"question": "How do air and surface temperature estimates compare for the same streets?", "indexes": [1, 3]},
         {"question": "How does canopy coverage affect residential road temperatures?", "indexes": [1, 2]}],
        [{"question": "Which cities exhibit different cooling effects?", "indexes": [2, 4]}],
        [{"question": "How does canopy尺寸 affect surface temperatures?", "indexes": [1, 3]},
         {"question": "Does shade affect pedestrians, and how does this vary by neighborhood?", "indexes": [1, 3]}],
    ])

    def upstream(request):
        assert request.url.path == "/api/chat"
        data = json.loads(request.content)
        assert data["format"]["properties"]["questions"]["maxItems"] == 2
        return httpx.Response(200, json={"message": {"content": json.dumps({"questions": next(drafts)})}})

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        url = "/api/v1/assistant/study-questions"
        assert client.post(url, json=body).json() == {"status": "suggested", "questions": [{
            "question": "How do air and surface temperature estimates compare for the same streets?",
            "citationIds": ["a1", "b1"],
        }]}
        assert client.post(url, json=body).json() == {"status": "no_match", "questions": []}
        assert client.post(url, json=body).json() == {"status": "no_match", "questions": []}
        assert client.post(url, json={**body, "citations": body["citations"][:2]}).json() == {
            "status": "no_match", "questions": [],
        }


def test_gap_questions_reject_untrusted_numbers_duplicate_indexes_and_novelty():
    body = {"topic": "Urban canopy and pedestrian heat", "citations": [
        {"id": "one", "study": "version-group-one", "title": "Urban trees", "excerpt": "We did not measure pedestrian air temperature."},
        {"id": "two", "study": "version-group-two", "title": "Pedestrian heat", "excerpt": "Future work should compare pedestrian air temperature."},
    ]}
    drafts = iter([
        {"question": "Does pedestrian air temperature decrease by 99 percent under urban canopy?", "indexes": [1, 2]},
        {"question": "How does urban canopy affect pedestrian air temperature?", "indexes": [1, 2, 2]},
        {"question": "Can a novel canopy measurement prove that pedestrian air temperature falls?", "indexes": [1, 2]},
    ])

    def upstream(request):
        return httpx.Response(200, json={"message": {"content": json.dumps({"questions": [next(drafts)]})}})

    with TestClient(create_app(settings(), transport=httpx.MockTransport(upstream))) as client:
        url = "/api/v1/assistant/study-questions"
        repeated = {**body, "citations": [body["citations"][0], {**body["citations"][1], "id": "one"}]}
        assert client.post(url, json=repeated).json() == {"status": "no_match", "questions": []}
        for _ in range(3):
            assert client.post(url, json=body).json() == {"status": "no_match", "questions": []}


def test_contact_receipt_is_issued_only_after_storage(tmp_path):
    body = {"name": "Test Researcher", "email": "test@example.org", "message": "A question about the literature search."}
    with TestClient(create_app(settings())) as client:
        assert client.post("/api/v1/contact", json=body).status_code == 503

    inbox = tmp_path / "private-contact"
    with TestClient(create_app(settings(contact_inbox=str(inbox)))) as client:
        assert client.post("/api/v1/contact", json={**body, "email": "invalid"}).status_code == 422
        assert client.post("/api/v1/contact", json={**body, "website": "example.org"}).status_code == 422
        result = client.post("/api/v1/contact", json=body)
    assert result.status_code == 201
    receipt = result.json()["receipt"]
    messages = list(inbox.glob("*.json"))
    assert len(messages) == 1 and messages[0].stem == receipt
    saved = json.loads(messages[0].read_text(encoding="utf-8"))
    assert saved["message"] == body["message"]
    assert "website" not in saved and "email" not in result.json()

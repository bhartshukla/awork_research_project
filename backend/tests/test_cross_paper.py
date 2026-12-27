from app.services.cross_paper import compare_papers


def test_compare_papers_missing_metadata():
    papers = [{"title": "A", "methodology": "survey"}, {"title": "B"}]
    out = compare_papers(papers)
    assert out["count"] == 2
    assert out["papers"][0]["methodology"] == "survey"
    assert out["papers"][1]["methodology"] == "unknown"
    assert out["papers"][1]["dataset"] == "unknown"

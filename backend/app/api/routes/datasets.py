import math
from typing import Annotated

from fastapi import APIRouter, Path, Request

from app.core.errors import AppError
from app.providers.base import ProviderError
from app.services.datasets import Dataset, DatasetResults, DatasetSearch

router = APIRouter(tags=["datasets"])


@router.post("/datasets/search", response_model=DatasetResults)
async def search_datasets(payload: DatasetSearch, request: Request) -> DatasetResults:
    return await request.app.state.dataset_catalog.search(payload)


@router.get("/datasets/figshare/{article_id}", response_model=Dataset)
async def figshare_dataset(article_id: Annotated[int, Path(gt=0, le=2**53 - 1)], request: Request) -> Dataset:
    try:
        dataset = await request.app.state.dataset_catalog.figshare_details(article_id)
    except TimeoutError as error:
        raise AppError(504, "timeout", "Figshare details did not arrive in time.") from error
    except ProviderError as error:
        delay = {"Retry-After": str(math.ceil(error.retry_after))} if error.retry_after is not None else None
        if error.code == "rate_limited":
            raise AppError(429, error.code, error.message, headers=delay) from error
        if error.status_code == 404:
            raise AppError(404, "dataset_not_found", "Figshare no longer lists this dataset.") from error
        if error.code == "timeout":
            raise AppError(504, error.code, error.message) from error
        raise AppError(502, error.code, error.message, headers=delay) from error
    if dataset is None:
        raise AppError(404, "dataset_not_found", "This Figshare record is not available as a dataset.")
    return dataset

from fastapi import APIRouter, Request

from app.services.datasets import DatasetResults, DatasetSearch

router = APIRouter(tags=["datasets"])


@router.post("/datasets/search", response_model=DatasetResults)
async def search_datasets(payload: DatasetSearch, request: Request) -> DatasetResults:
    return await request.app.state.dataset_catalog.search(payload)

from pydantic import BaseModel, ConfigDict


class StrictRequestModel(BaseModel):
    """Base schema for request payloads that rejects unknown JSON fields."""

    model_config = ConfigDict(extra="forbid")

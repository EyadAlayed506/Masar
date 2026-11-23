from sqlmodel import Field, Session, SQLModel, create_engine, select
from typing import Annotated
from .enums import EmploymentTypeEnum, WorkModeEnum, ApplicationStatusEnum
from datetime import datetime,timezone
class Application(SQLModel,table=True):
    __tablename__="applications"
    id:Annotated[int | None,Field(primary_key=True,default=None)]
    company_name:Annotated[str,Field(nullable=False)]
    position:Annotated[str,Field(nullable=False)]
    employment_type:Annotated[EmploymentTypeEnum|None,Field(nullable=True,default=None)]
    work_mode:Annotated[WorkModeEnum|None,Field(nullable=True,default=None)]

    status:Annotated[ApplicationStatusEnum,
        Field(nullable=False,default=ApplicationStatusEnum.APPLIED)]
    user_id: int = Field(
    foreign_key="users.id",
    nullable=False,
    ondelete="CASCADE",
    index=True
)
    applied_at:Annotated[datetime | None, Field(default=None,nullable=True)]
    status_updated_at:Annotated[datetime, Field(
            default_factory=lambda: datetime.now(timezone.utc),
            nullable=False
        )]


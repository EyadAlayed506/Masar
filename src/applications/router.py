from datetime import datetime, timezone

from .schemas import ApplicationRead,ApplicationCreate,ApplicationUpdate
from fastapi import APIRouter, HTTPException, status
from sqlmodel import select

from .enums import ApplicationStatusEnum

from ..database import SessionDep
from ..dependencies import CurrentUserDep
from .models import Application
#`POST /applications` returns `201`. It links the application to the current user,
#  defaults `status` to `applied`, and sets `status_updated_at`.
router = APIRouter(prefix="/applications", tags=["applications"])

@router.post("/", status_code=201, response_model=ApplicationRead)

def create_application(application: ApplicationCreate,session:SessionDep,
                       current_user:CurrentUserDep):
    new_application=Application(
        company_name=application.company_name,
        position=application.position,
        employment_type=application.employment_type,
        work_mode=application.work_mode,
        # Owner comes from the token, never from the request body (SCOPE.md).
        user_id=current_user.id,
        # status defaults to "applied" and status_updated_at to now, both in the model.
        
        status=application.status,
        applied_at=application.applied_at
    )
    session.add(new_application)
    session.commit()
    session.refresh(new_application)
    return new_application



@router.get("/", status_code=200, response_model=list[ApplicationRead])
def get_applications(session:SessionDep,
                     current_user:CurrentUserDep,
                     status: ApplicationStatusEnum | None = None,
                     company: str | None = None):
    # Only this user's applications.
    query = select(Application).where(Application.user_id == current_user.id)

    # Status: exact match (FastAPI returns 422 for values not in the enum).
    #when status
    if status :
        query = query.where(Application.status == status)

    # Company: case-insensitive partial match (SCOPE.md §2).
    #when input is empty string, it will be ignored and return all applications for the user
    if company:
        query = query.where(Application.company_name.ilike(f"%{company.strip()}%"))

    query = query.order_by(Application.status_updated_at.desc(), Application.id.desc())
    return session.exec(query).all()


#- [ ] `GET /applications/{id}` returns `404` if the 
# application is missing or belongs to another user.

@router.get("/{application_id}", status_code=200, response_model=ApplicationRead)
def get_application(session:SessionDep,
                     current_user:CurrentUserDep,
                     application_id:int):
    query = select(Application).where(
        Application.id == application_id,
        Application.user_id == current_user.id,
    )
    application = session.exec(query).first()
    if application is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return application



#  - [ ] `ApplicationUpdate` schema for `PATCH`:
#     - an empty body `{}` returns `422`
#     - `company_name`, `position` or `status` set to `null` returns `422`
#     - `employment_type`, `work_mode` and `applied_at` can be set to `null`
#   - [ ] `PATCH /applications/{id}` only changes the fields that were sent, and updates 

@router.patch("/{application_id}",response_model=ApplicationRead,status_code=200)
def patch_application(application_id:int,updated_application:ApplicationUpdate,
                      session:SessionDep,current_user:CurrentUserDep):
    query = select(Application).where(
        Application.id == application_id,
        Application.user_id == current_user.id,
    )
    application = session.exec(query).first()
    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )
    data = updated_application.model_dump(exclude_unset=True)
    if "status" in data and data["status"] != application.status:
        application.status_updated_at = datetime.now(timezone.utc)
    for field, value in data.items():
        setattr(application, field, value)

    session.add(application)
    session.commit()
    session.refresh(application)

    return application


#- [ ] `DELETE /applications/{id}` returns `204` with no body.
@router.delete("/{application_id}",status_code=204)
def delete_application(application_id:int,
                      session:SessionDep,current_user:CurrentUserDep):

    query=select(Application).where(Application.user_id==current_user.id,
                                    Application.id==application_id)
    application=session.exec(query).first()
    if application is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found",
        )
    session.delete(application)   # mark it for deletion
    session.commit()              # this is when the DELETE actually runs in Postgres
    




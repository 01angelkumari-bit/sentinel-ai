from types import SimpleNamespace
from uuid import uuid4

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine, func, insert, select
from sqlalchemy.orm import Session

from app.api.v1.routes.dashboard import summary
from app.application.files.sales_import import SalesCsvImporter
from app.domain.business.models import SalesOrder
from app.domain.users.models import Organization
from app.infrastructure.database import Base


@pytest.fixture
def workspace():
    engine = create_engine("sqlite:///:memory:")
    with engine.connect() as connection:
        connection.exec_driver_sql("PRAGMA foreign_keys=ON")
    Base.metadata.create_all(engine)
    organization_id = uuid4()
    with Session(engine, autoflush=False) as db:
        db.execute(insert(Organization).values(id=organization_id, name="Test workspace"))
        db.commit()
        yield db, organization_id
    engine.dispose()


def sales_csv(rows: int) -> bytes:
    header = "Date,Revenue,Orders,Cancelled,Region,Product,Customer\n"
    records = [f"2024-01-01,10,1,0,West,Product {i % 3},Customer {i % 4}\n" for i in range(rows)]
    return (header + "".join(records)).encode()


def test_batched_import_produces_dashboard_summary(workspace):
    db, organization_id = workspace
    imported = SalesCsvImporter(db, organization_id).import_if_supported("text/csv", sales_csv(1001))
    result = summary(SimpleNamespace(organization_id=organization_id), db)
    assert imported == 1001
    assert result.revenue == 10010
    assert result.profit is None
    assert result.employees == 0
    assert result.source_counts["employees"] == 0
    assert result.source_counts["sales"] == 1001
    assert result.source_counts["customers"] == 4
    assert len(result.revenue_overview) == 1


def test_invalid_row_rolls_back_previously_flushed_batches(workspace):
    db, organization_id = workspace
    data = sales_csv(501) + b"invalid-date,10,1,0,West,Product,Customer\n"
    with pytest.raises(HTTPException) as error:
        SalesCsvImporter(db, organization_id).import_if_supported("text/csv", data)
    assert error.value.status_code == 422
    assert db.scalar(select(func.count()).select_from(SalesOrder)) == 0


def test_import_preserves_revenue_when_unit_price_has_fractional_cents(workspace):
    db, organization_id = workspace
    data = b"Date,Revenue,Orders,Cancelled,Region,Product,Customer\n2024-01-01,10,3,0,West,Monitor,Customer\n"
    SalesCsvImporter(db, organization_id).import_if_supported("text/csv", data)
    assert summary(SimpleNamespace(organization_id=organization_id), db).revenue == 10


def test_reports_do_not_invent_profit_for_imported_sales(workspace):
    from app.application.analytics.service import BusinessAnalyticsService
    from app.application.files.service import build_pdf
    from app.repositories.business_analytics import BusinessAnalyticsRepository

    db, organization_id = workspace
    SalesCsvImporter(db, organization_id).import_if_supported("text/csv", sales_csv(10))
    analytics = BusinessAnalyticsService(BusinessAnalyticsRepository(db, organization_id))
    overview = analytics.overview(None, None)
    products = analytics.products(None, None, 10)
    regions = analytics.regions(None, None)
    assert overview["profit"] is None
    assert overview["gross_margin_percent"] is None
    assert all(item["profit"] is None and item["gross_margin_percent"] is None for item in products)
    assert all(item["profit"] is None for item in regions)
    pdf = build_pdf({"overview": overview, "products": products, "regions": regions,
                     "customers": analytics.customer_ltv(10), "generated_at": "2026-12-22"})
    assert pdf.startswith(b"%PDF-")

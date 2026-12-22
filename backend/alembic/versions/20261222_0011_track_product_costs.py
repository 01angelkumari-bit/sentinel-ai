"""Track whether product costs were supplied or inferred during CSV import."""
from alembic import op
import sqlalchemy as sa

revision = "20261222_0011"
down_revision = "20260816_0010"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("products", sa.Column("cost_is_estimated", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.execute(
        "UPDATE products SET cost_is_estimated = true "
        "WHERE sku LIKE 'CSV-%' AND category_id IN "
        "(SELECT id FROM product_categories WHERE name LIKE 'Imported Sales %')"
    )


def downgrade() -> None:
    op.drop_column("products", "cost_is_estimated")

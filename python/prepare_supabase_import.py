
import csv
from pathlib import Path

# =====================================================
# HOTEL INTELLIGENCE DASHBOARD
# PREPARE CSV FOR SUPABASE IMPORT
# =====================================================

BASE_DIR = Path(__file__).resolve().parent.parent

SOURCE_FILE = (
    BASE_DIR
    / "data"
    / "processed"
    / "hotel_bookings_processed.csv"
)

OUTPUT_FILE = (
    BASE_DIR
    / "data"
    / "processed"
    / "hotel_bookings_supabase_import.csv"
)

# Kolom yang sesuai dengan tabel public.bookings.
# id, record_source, dan inserted_at tidak disertakan
# karena database akan mengisinya secara otomatis/default.

COLUMNS = [
    "hotel",
    "is_canceled",
    "lead_time",
    "arrival_date_year",
    "arrival_month_number",
    "arrival_date_month",
    "arrival_date",
    "total_nights",
    "stays_in_weekend_nights",
    "stays_in_week_nights",
    "adults",
    "children",
    "babies",
    "guest_count",
    "country_display",
    "market_segment_display",
    "distribution_channel_display",
    "customer_type_display",
    "is_repeated_guest",
    "adr",
    "reservation_status",
]


def main():
    if not SOURCE_FILE.exists():
        raise FileNotFoundError(
            f"File sumber tidak ditemukan: {SOURCE_FILE}"
        )

    print("Membaca dataset hasil preprocessing...")

    total_rows = 0

    with SOURCE_FILE.open(
        "r",
        encoding="utf-8-sig",
        newline="",
    ) as source:

        reader = csv.DictReader(source)

        if not reader.fieldnames:
            raise ValueError("CSV sumber tidak memiliki header.")

        missing_columns = [
            column
            for column in COLUMNS
            if column not in reader.fieldnames
        ]

        if missing_columns:
            raise ValueError(
                f"Kolom berikut tidak ditemukan: {missing_columns}"
            )

        with OUTPUT_FILE.open(
            "w",
            encoding="utf-8",
            newline="",
        ) as output:

            writer = csv.DictWriter(
                output,
                fieldnames=COLUMNS,
                extrasaction="ignore",
            )

            writer.writeheader()

            for row in reader:
                selected_row = {
                    column: row.get(column) or None
                    for column in COLUMNS
                }

                writer.writerow(selected_row)
                total_rows += 1

    size_mb = OUTPUT_FILE.stat().st_size / (1024 * 1024)

    print("\n====================================")
    print("PERSIAPAN IMPOR SUPABASE BERHASIL")
    print("====================================")
    print(f"Total baris : {total_rows:,}")
    print(f"Total kolom : {len(COLUMNS)}")
    print(f"Ukuran file : {size_mb:.2f} MB")
    print(f"Output      : {OUTPUT_FILE}")
    print("====================================")


if __name__ == "__main__":
    main()

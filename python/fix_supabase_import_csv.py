
import csv
from decimal import Decimal
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]

INPUT_CSV = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "hotel_bookings_supabase_import.csv"
)

OUTPUT_CSV = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "hotel_bookings_supabase_import_fixed.csv"
)

EXPECTED_ROWS = 119390


def fix_guest_count():
    print("Memperbaiki format kolom guest_count...")

    if not INPUT_CSV.exists():
        raise FileNotFoundError(f"CSV tidak ditemukan: {INPUT_CSV}")

    converted = 0
    total_rows = 0

    with open(
        INPUT_CSV, "r", encoding="utf-8-sig", newline=""
    ) as source:

        reader = csv.DictReader(source)

        if not reader.fieldnames or "guest_count" not in reader.fieldnames:
            raise ValueError("Kolom guest_count tidak ditemukan.")

        with open(
            OUTPUT_CSV, "w", encoding="utf-8", newline=""
        ) as destination:

            writer = csv.DictWriter(
                destination,
                fieldnames=reader.fieldnames
            )

            writer.writeheader()

            for row_number, row in enumerate(reader, start=2):
                raw_value = (row["guest_count"] or "").strip()

                if raw_value:
                    value = Decimal(raw_value)

                    if not value.is_finite():
                        raise ValueError(
                            f"Nilai tidak valid pada baris {row_number}."
                        )

                    if value != value.to_integral_value():
                        raise ValueError(
                            f"guest_count bukan bilangan bulat "
                            f"pada baris {row_number}: {raw_value}"
                        )

                    fixed_value = str(int(value))

                    if fixed_value != raw_value:
                        converted += 1

                    row["guest_count"] = fixed_value

                writer.writerow(row)
                total_rows += 1

    if total_rows != EXPECTED_ROWS:
        raise ValueError(
            f"Jumlah baris tidak sesuai: {total_rows:,}"
        )

    print("\n====================================")
    print("PERBAIKAN CSV BERHASIL")
    print("====================================")
    print(f"Total baris       : {total_rows:,}")
    print(f"Nilai dikonversi  : {converted:,}")
    print(f"File hasil        : {OUTPUT_CSV.name}")
    print("====================================")


if __name__ == "__main__":
    fix_guest_count()

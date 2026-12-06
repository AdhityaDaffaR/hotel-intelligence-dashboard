from __future__ import annotations

import random
import sys
import time
from datetime import date, timedelta
from pathlib import Path
from typing import Any

import psycopg
from dotenv import dotenv_values


PROJECT_ROOT = Path(__file__).resolve().parents[1]
ENV_FILE = PROJECT_ROOT / ".env.import"

INSERT_SQL = """
INSERT INTO public.bookings (
    hotel,
    is_canceled,
    lead_time,
    arrival_date_year,
    arrival_month_number,
    arrival_date_month,
    arrival_date,
    total_nights,
    stays_in_weekend_nights,
    stays_in_week_nights,
    adults,
    children,
    babies,
    guest_count,
    country_display,
    market_segment_display,
    distribution_channel_display,
    customer_type_display,
    is_repeated_guest,
    adr,
    reservation_status,
    record_source
)
VALUES (
    %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
    %s, %s, %s, %s, %s, %s, %s, %s, %s, 'simulated'
)
RETURNING id, hotel, arrival_date, reservation_status, adr;
"""

REFERENCE_SQL = """
SELECT
    hotel,
    country_display,
    market_segment_display,
    distribution_channel_display,
    customer_type_display
FROM public.bookings
WHERE record_source = 'historical'
ORDER BY random()
LIMIT 500;
"""


def load_database_url() -> str:
    """Load the PostgreSQL URL without printing or exposing its value."""
    if not ENV_FILE.exists():
        raise FileNotFoundError(
            f"File konfigurasi tidak ditemukan: {ENV_FILE}\n"
            "Pastikan .env.import berada di folder utama project."
        )

    values = dotenv_values(ENV_FILE)
    preferred_names = (
        "SUPABASE_DB_URL",
        "DATABASE_URL",
        "DB_URL",
        "POSTGRES_URL",
        "SUPABASE_CONNECTION_STRING",
    )

    for name in preferred_names:
        value = values.get(name)
        if isinstance(value, str) and value.strip().startswith(
            ("postgres://", "postgresql://")
        ):
            return value.strip()

    # Fallback: detect a PostgreSQL URL under another environment variable name.
    for value in values.values():
        if isinstance(value, str) and value.strip().startswith(
            ("postgres://", "postgresql://")
        ):
            return value.strip()

    raise ValueError(
        "URL PostgreSQL tidak ditemukan di .env.import.\n"
        "Pastikan file tersebut memiliki variabel yang berisi URL yang diawali "
        "postgres:// atau postgresql://."
    )


def ask_int(prompt: str, default: int, minimum: int = 0) -> int:
    while True:
        raw = input(f"{prompt} [{default}]: ").strip()
        if not raw:
            return default
        try:
            value = int(raw)
            if value < minimum:
                print(f"Masukkan angka minimal {minimum}.")
                continue
            return value
        except ValueError:
            print("Masukkan angka bulat yang valid.")


def create_simulated_booking(reference_rows: list[tuple[Any, ...]]) -> tuple[Any, ...]:
    """Build one plausible row, reusing actual category values from the dataset."""
    reference = random.choice(reference_rows)
    (
        hotel,
        country,
        market_segment,
        distribution_channel,
        customer_type,
    ) = reference

    # Generate arrival dates within the last 365 days so recent-year filters
    # and monthly charts can show the simulated activity.
    arrival = date.today() - timedelta(days=random.randint(0, 365))

    adults = random.choices([1, 2, 3, 4], weights=[12, 65, 17, 6], k=1)[0]
    children = random.choices([0, 1, 2], weights=[78, 16, 6], k=1)[0]
    babies = random.choices([0, 1], weights=[96, 4], k=1)[0]
    guest_count = adults + children + babies

    total_nights = random.randint(1, 14)
    weekend_nights = random.randint(0, min(2, total_nights))
    week_nights = total_nights - weekend_nights

    reservation_status = random.choices(
        ["Check-Out", "Canceled", "No-Show"],
        weights=[78, 18, 4],
        k=1,
    )[0]
    is_canceled = 0 if reservation_status == "Check-Out" else 1

    lead_time = random.randint(0, 180)
    adr = round(random.triangular(45.0, 450.0, 155.0), 2)
    is_repeated_guest = random.choices([0, 1], weights=[93, 7], k=1)[0]

    return (
        hotel or "City Hotel",
        is_canceled,
        lead_time,
        arrival.year,
        arrival.month,
        arrival.strftime("%B"),
        arrival.isoformat(),
        total_nights,
        weekend_nights,
        week_nights,
        adults,
        float(children),
        babies,
        guest_count,
        country,
        market_segment,
        distribution_channel,
        customer_type,
        is_repeated_guest,
        adr,
        reservation_status,
    )


def main() -> int:
    print("=" * 62)
    print("       HOTEL INTELLIGENCE DASHBOARD - SIMULATED DATA")
    print("=" * 62)
    print("Data akan dimasukkan ke Supabase satu per satu.")
    print("Dashboard yang terbuka akan menerima event Realtime INSERT.\n")

    count = ask_int("Jumlah data simulasi", default=10, minimum=1)
    interval = ask_int("Jeda antar-data dalam detik", default=2, minimum=0)

    print("\nRingkasan:")
    print(f"- Jumlah data : {count}")
    print(f"- Jeda        : {interval} detik")
    print("- Periode     : 365 hari terakhir")
    print("- Sumber      : simulated")

    confirmation = input("\nMulai memasukkan data? (y/n): ").strip().lower()
    if confirmation not in {"y", "yes", "ya"}:
        print("Dibatalkan. Tidak ada data yang dimasukkan.")
        return 0

    try:
        database_url = load_database_url()
        print("\nMenghubungkan ke database...")

        with psycopg.connect(database_url) as connection:
            with connection.cursor() as cursor:
                cursor.execute(REFERENCE_SQL)
                reference_rows = cursor.fetchall()

            if not reference_rows:
                raise RuntimeError(
                    "Tidak ditemukan data historical untuk mengambil kategori "
                    "referensi. Pastikan data historis masih tersedia."
                )

            print(
                f"Terhubung. {len(reference_rows)} baris referensi kategori "
                "berhasil dibaca.\n"
            )

            successful = 0
            for index in range(count):
                simulated_row = create_simulated_booking(reference_rows)

                try:
                    with connection.cursor() as cursor:
                        cursor.execute(INSERT_SQL, simulated_row)
                        inserted = cursor.fetchone()
                    connection.commit()  # Commit each row to emit Realtime promptly.
                except Exception:
                    connection.rollback()
                    raise

                successful += 1
                row_id, hotel, arrival_date, status, adr = inserted
                print(
                    f"[{successful}/{count}] INSERT OK | "
                    f"ID: {row_id} | {hotel} | {arrival_date} | "
                    f"{status} | ADR: {adr:.2f}"
                )

                if index < count - 1 and interval > 0:
                    time.sleep(interval)

            print("\nSelesai. Semua data simulasi berhasil dimasukkan.")
            print(f"Total berhasil: {successful} dari {count}")
            print(
                "Periksa dashboard. Catatan: data simulasi tersimpan di database "
                "sampai dihapus secara manual."
            )

        return 0

    except KeyboardInterrupt:
        print("\nProses dihentikan oleh pengguna. Data yang sudah berhasil di-commit "
              "tetap tersimpan di Supabase.")
        return 130
    except (FileNotFoundError, ValueError, RuntimeError, psycopg.Error) as error:
        print(f"\nGAGAL: {error}", file=sys.stderr)
        return 1
    except Exception as error:
        print(f"\nTerjadi kesalahan yang tidak terduga: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())

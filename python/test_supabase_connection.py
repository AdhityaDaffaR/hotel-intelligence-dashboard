
import os
from pathlib import Path

import psycopg
from dotenv import load_dotenv


# Lokasi root project
PROJECT_ROOT = Path(__file__).resolve().parents[1]
ENV_FILE = PROJECT_ROOT / ".env.import"

# Membaca konfigurasi database
load_dotenv(dotenv_path=ENV_FILE)

database_url = os.getenv("DATABASE_URL")

if not database_url:
    raise RuntimeError(
        "DATABASE_URL tidak ditemukan. Periksa file .env.import."
    )


def test_connection():
    print("Menghubungkan ke Supabase PostgreSQL...")

    try:
        with psycopg.connect(
            database_url,
            connect_timeout=15,
        ) as connection:

            with connection.cursor() as cursor:
                cursor.execute("""
                    SELECT
                        current_database(),
                        COUNT(*)
                    FROM public.bookings;
                """)

                database_name, total_rows = cursor.fetchone()

        print("\n====================================")
        print("KONEKSI SUPABASE BERHASIL")
        print("====================================")
        print(f"Database       : {database_name}")
        print(f"Jumlah data    : {total_rows:,} baris")
        print("====================================")

    except Exception as error:
        print("\nKONEKSI GAGAL")
        print(f"Jenis error: {type(error).__name__}")
        print(f"Pesan      : {error}")


if __name__ == "__main__":
    test_connection()

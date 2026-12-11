"""Run each SQLite analysis query against a compatible wide CSV in memory."""
import argparse
from pathlib import Path
from portfolio import database, load

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('csv')
    parser.add_argument('--as-of', default='2026-06-09')
    args = parser.parse_args()
    db = database(*load(args.csv), ROOT/'sql/schema.sql')
    for index, query in enumerate((ROOT/'sql/analysis.sql').read_text().split(';'), 1):
        if not query.strip():
            continue
        cursor = db.execute(query, {'as_of': args.as_of})
        print(f'\nQuery {index}: ' + ' | '.join(col[0] for col in cursor.description))
        for row in cursor:
            print(' | '.join(str(value) for value in row))
    db.close()


if __name__ == '__main__':
    main()

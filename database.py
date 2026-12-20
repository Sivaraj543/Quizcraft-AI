
import sqlite3

def get_db_connection():
    connection = sqlite3.connect("users.db")
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def create_users_table():
    connection = get_db_connection()

    connection.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    connection.commit()
    connection.close()

    print("Users table created successfully!")


if __name__ == "__main__":
    create_users_table()


def create_test_history_table():
    connection = get_db_connection()

    connection.execute("""
        CREATE TABLE IF NOT EXISTS test_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            subject TEXT NOT NULL DEFAULT '',
            topic TEXT NOT NULL,
            difficulty TEXT NOT NULL DEFAULT '',
            total_questions INTEGER NOT NULL,
            score INTEGER NOT NULL,
            percentage REAL NOT NULL,
            answers_json TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE
        )
    """)

    columns = {
        row["name"]
        for row in connection.execute("PRAGMA table_info(test_history)")
    }
    if "subject" not in columns:
        connection.execute(
            "ALTER TABLE test_history ADD COLUMN subject TEXT NOT NULL DEFAULT ''"
        )
    if "difficulty" not in columns:
        connection.execute(
            "ALTER TABLE test_history ADD COLUMN difficulty TEXT NOT NULL DEFAULT ''"
        )

    connection.commit()
    connection.close()

    print("Test history table created successfully!")

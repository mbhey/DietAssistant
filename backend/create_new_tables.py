import sys
import os

# Add the current directory to sys.path so we can import database
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database import create_tables

if __name__ == "__main__":
    print("Creating tables...")
    create_tables()
    print("Tables created successfully.")

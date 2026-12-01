"""
Administrative command line. The ONLY way to create the first administrator: public registration can
never produce one, and no default admin account ships with the app.

  python -m app.cli create-admin --email you@example.com --name "Your Name"
  python -m app.cli promote --email existing.user@example.com --role admin
  python -m app.cli list-users

The password comes from a hidden interactive prompt (or MODULAB_ADMIN_PASSWORD for scripted setup)
and is never accepted as a command-line argument, so it cannot leak into shell history or `ps`.
"""
from __future__ import annotations

import argparse
import getpass
import os
import re
import sqlite3
import sys

from .db import users as repo
from .db.database import init_db
from .security import hash_password, password_problems


def _read_password(email: str, name: str) -> str:
    env = os.environ.get("MODULAB_ADMIN_PASSWORD")
    if env:
        password = env
    elif sys.stdin.isatty():
        password = getpass.getpass("Password: ")
        if password != getpass.getpass("Confirm password: "):
            sys.exit("Passwords do not match.")
    else:
        sys.exit("No terminal available. Set MODULAB_ADMIN_PASSWORD for non-interactive use.")
    problems = password_problems(password, email, name)
    if problems:
        sys.exit("Password rejected: " + " ".join(problems))
    return password


def create_admin(email: str, name: str) -> None:
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        sys.exit("Invalid email address.")
    init_db()
    password = _read_password(email, name)
    try:
        user = repo.create_user(email, name.strip(), hash_password(password), role="admin")
    except sqlite3.IntegrityError:
        sys.exit(f"An account for {email} already exists. Use 'promote' to change its role.")
    repo.audit("admin_created_via_cli", target=user, detail="created from the command line")
    print(f"Administrator created: {user['email']} (id {user['id']})")


def promote(email: str, role: str) -> None:
    init_db()
    user = repo.get_by_email(email)
    if not user:
        sys.exit("No account with that email.")
    repo.set_role(user["id"], role)
    repo.audit("role_changed_via_cli", target=user, detail=f"{user['role']} -> {role}")
    print(f"{user['email']} is now: {role}")


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m app.cli", description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("create-admin"); a.add_argument("--email", required=True); a.add_argument("--name", required=True)
    p = sub.add_parser("promote"); p.add_argument("--email", required=True)
    p.add_argument("--role", choices=["student", "instructor", "admin"], default="admin")
    sub.add_parser("list-users")
    args = parser.parse_args()
    if args.cmd == "create-admin":
        create_admin(args.email, args.name)
    elif args.cmd == "promote":
        promote(args.email, args.role)
    else:
        init_db()
        users, total = repo.list_users(page_size=100)
        for u in users:
            print(f"{u['id']:>4}  {u['role']:<10} {'active' if u['is_active'] else 'DISABLED':<9} {u['email']}")
        print(f"{total} user(s)")


if __name__ == "__main__":
    main()

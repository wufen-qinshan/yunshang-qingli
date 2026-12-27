CREATE TABLE favorites (
  account TEXT NOT NULL, src TEXT NOT NULL, dst TEXT NOT NULL, created INTEGER NOT NULL,
  PRIMARY KEY (account, src, dst)
);
--> statement-breakpoint
CREATE TABLE rooms (
  id TEXT PRIMARY KEY, owner TEXT NOT NULL, src TEXT NOT NULL, dst TEXT NOT NULL,
  created INTEGER NOT NULL, expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX room_owner ON rooms(owner, created);
--> statement-breakpoint
CREATE INDEX room_expiry ON rooms(expires);
--> statement-breakpoint
CREATE TABLE members (
  room TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  account TEXT NOT NULL, seat INTEGER NOT NULL CHECK(seat BETWEEN 1 AND 24),
  joined INTEGER NOT NULL, PRIMARY KEY(room,account), UNIQUE(room,seat)
);
--> statement-breakpoint
CREATE TABLE notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  seat INTEGER NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX room_notes ON notes(room,id);

CREATE TABLE entries(id TEXT PRIMARY KEY, owner TEXT NOT NULL, kind INTEGER NOT NULL, state TEXT NOT NULL, content TEXT NOT NULL, revision TEXT NOT NULL, created INTEGER NOT NULL);
--> statement-breakpoint
CREATE UNIQUE INDEX one_profile ON entries(owner) WHERE kind=1;

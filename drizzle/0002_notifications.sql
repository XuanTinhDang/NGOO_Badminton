CREATE TABLE subscriptions(endpoint TEXT PRIMARY KEY, payload TEXT NOT NULL, created INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE sent_events(event TEXT PRIMARY KEY, created INTEGER NOT NULL);

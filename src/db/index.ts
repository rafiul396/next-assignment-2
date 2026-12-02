import { Pool } from "pg";
import config from "../config";

export const pool = new Pool({
  connectionString: config.connection_string,
});

export const initDB = async () => {
  try {
    await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password TEXT NOT NULL,
                role VARCHAR(20) NOT NULL DEFAULT 'attendee'
                    CHECK (role IN ('attendee', 'organizer')),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            `);

    await pool.query(`
                CREATE TABLE IF NOT EXISTS events (
                id SERIAL PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                description TEXT NOT NULL,
                category VARCHAR(100) NOT NULL,
                date TIMESTAMP NOT NULL,
                location TEXT NOT NULL,
                total_seats INTEGER NOT NULL CHECK (total_seats > 0),
                available_seats INTEGER NOT NULL DEFAULT 0 CHECK (
                    available_seats >= 0 AND available_seats <= total_seats
                ),
                price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
                organizer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
                CREATE OR REPLACE FUNCTION set_available_seats()
    RETURNS TRIGGER AS $$
    BEGIN
        NEW.available_seats := NEW.total_seats;
        RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS event_seats_trigger ON events;

    CREATE TRIGGER event_seats_trigger
    BEFORE INSERT ON events
    FOR EACH ROW
    EXECUTE FUNCTION set_available_seats();
                `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS bookings (
        id             BIGSERIAL PRIMARY KEY,
        event_id       BIGINT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        attendee_id    BIGINT NOT NULL REFERENCES users(id),
        tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
        total_price    DECIMAL(10,2) NOT NULL,
        status         VARCHAR(10) NOT NULL DEFAULT 'confirmed'
                        CHECK (status IN ('confirmed','cancelled')),
        created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
        )
        `);

    console.log("Connecting with Database Successfully!!");
  } catch (error) {
    console.log(error);
  }
};

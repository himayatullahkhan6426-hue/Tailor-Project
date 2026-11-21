import { useEffect, useState } from "react";
import { initializeDatabase } from "../services/initializationService";

function DatabaseInitializer({ children }) {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const startDatabase = async () => {
      try {
        await initializeDatabase();
        setIsReady(true);
      } catch (err) {
        console.error("Database initialization failed:", err);
        setError("Unable to initialize Tailor Desk database.");
      }
    };

    startDatabase();
  }, []);

  if (error) {
    return <div className="database-error">{error}</div>;
  }

  if (!isReady) {
    return (
      <div className="database-loading">
        <h2>Tailor Desk</h2>
        <p>Preparing your workspace...</p>
      </div>
    );
  }

  return children;
}

export default DatabaseInitializer;
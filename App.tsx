import React, { useEffect } from 'react';
import { Layout } from './components/Layout';
import { db } from './services/db';

const App: React.FC = () => {
  
  // Optional: Warm up DB connection or handle migration here
  useEffect(() => {
    const init = async () => {
        try {
            // Casting to any to avoid "Property 'open' does not exist" error in some TS environments
            await (db as any).open();
            console.log("Database initialized");
        } catch (e) {
            console.error("Failed to open database", e);
        }
    };
    init();
  }, []);

  return (
    <div className="text-sm font-sans">
      <Layout />
    </div>
  );
};

export default App;
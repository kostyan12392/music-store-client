import { useState } from 'react';
import Login from './components/Login';
import ProductList from './components/ProductList';
import StoreChat from './components/StoreChat';
import './App.css';

function App() {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  return (
    <div className="app">
      <header className="app-header">
        <span>
          {user.email} ({user.role})
        </span>
        <button onClick={handleLogout}>Выйти</button>
      </header>
      <main className="app-main">
        <ProductList user={user} />
        <StoreChat user={user} />
      </main>
    </div>
  );
}

export default App;
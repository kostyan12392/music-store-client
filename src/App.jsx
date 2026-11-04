import { useState } from 'react';
import Login from './components/Login';
import ProductList from './components/ProductList';
import './App.css';

function App() {
  // Пользователь из localStorage (если уже залогинен)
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
      <ProductList user={user} />
    </div>
  );
}

export default App;
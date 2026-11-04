import { useState, useEffect } from 'react';
import {
  fetchProducts,
  addProduct,
  updateProduct,
  deleteProduct,
} from '../api';
import './ProductList.css';

function ProductList({ user }) {
  // Данные с сервера
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Поля формы добавления
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [price, setPrice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Поиск с debounce
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Состояние для РЕДАКТИРОВАНИЯ (встроенное)
  const [editingId, setEditingId] = useState(null);
  const [editPriceValue, setEditPriceValue] = useState('');

  const isAdmin = user?.role === 'admin';

  // === ЗАГРУЗКА ===
  async function loadProducts() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchProducts(searchQuery);
      setProducts(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка загрузки товаров');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, [searchQuery]);

  // Debounce для поиска
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Заголовок вкладки
  useEffect(() => {
    document.title = `Каталог (${products.length})`;
  }, [products.length]);

  // === ДОБАВЛЕНИЕ ===
  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim() || !artist.trim() || !price) {
      alert('Заполните все поля');
      return;
    }

    const tempProduct = {
      id: Date.now(), 
      title: title.trim(),
      artist: artist.trim(),
      price: Number(price),
      stock: 10, // Жестко задаем склад
      genre: 'Other',
      format: 'Vinyl',
      _optimistic: true,
    };

    setProducts((prev) => [...prev, tempProduct]);
    setTitle('');
    setArtist('');
    setPrice('');
    setIsSubmitting(true);

    try {
      const { id, _optimistic, ...dataToSend } = tempProduct;
      const res = await addProduct(dataToSend);
      setProducts((prev) =>
        prev.map((p) => (p.id === tempProduct.id ? res.data : p))
      );
    } catch (err) {
      setProducts((prev) => prev.filter((p) => p.id !== tempProduct.id));
      alert(err.response?.data?.error || 'Не удалось добавить товар');
    } finally {
      setIsSubmitting(false);
    }
  }

  // === УДАЛЕНИЕ ===
  async function handleDelete(id) {
    const backup = products;
    setProducts((prev) => prev.filter((p) => p.id !== id));
    try {
      await deleteProduct(id);
    } catch (err) {
      setProducts(backup);
      alert(err.response?.data?.error || 'Не удалось удалить товар');
    }
  }

  // === РЕДАКТИРОВАНИЕ: Шаг 1 (Начать) ===
  function startEdit(product) {
    setEditingId(product.id);
    setEditPriceValue(product.price);
  }

  // === РЕДАКТИРОВАНИЕ: Шаг 2 (Сохранить) ===
  async function saveEdit(product) {
    const newPriceNum = Number(editPriceValue);
    if (isNaN(newPriceNum) || newPriceNum <= 0) {
      alert('Введите корректную цену (больше 0)');
      return;
    }

    const backup = products;
    
    // Формируем объект для отправки (убираем служебные поля)
    const { createdAt, updatedAt, rating, _optimistic, ...cleanProduct } = product;
    const updatedData = { ...cleanProduct, price: newPriceNum };

    // Оптимистично обновляем UI
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, price: newPriceNum } : p))
    );
    setEditingId(null); // Скрываем режим редактирования

    try {
      // Отправляем PUT запрос
      const res = await updateProduct(product.id, updatedData);
      // Обновляем реальными данными с сервера
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? res.data : p))
      );
    } catch (err) {
      // Откат при ошибке
      setProducts(backup);
      alert(err.response?.data?.error || 'Не удалось обновить товар');
    }
  }

  // === РЕНДЕР ===
  if (loading && products.length === 0) return <p className="loading">Загрузка товаров...</p>;
  
  if (error && products.length === 0) {
    return (
      <div className="error-block">
        <p className="error-message">{error}</p>
        <button onClick={loadProducts}>Повторить</button>
      </div>
    );
  }

  return (
    <div className="product-list">
      <h1>Каталог музыкальных товаров</h1>

      <input
        type="text"
        placeholder="🔍 Поиск по названию или исполнителю..."
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        className="search-input"
      />

      {isAdmin && (
        <form onSubmit={handleAdd} className="add-form">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Название" />
          <input value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="Исполнитель" />
          <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Цена" min="0" />
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Добавление...' : 'Добавить'}
          </button>
        </form>
      )}

      {products.length === 0 ? (
        <p className="empty">{searchQuery ? 'Ничего не найдено' : 'Нет товаров'}</p>
      ) : (
        <ul className="items">
          {products.map((product) => (
            <li key={product.id} className={`item ${product._optimistic ? 'optimistic' : ''}`}>
              
              <div className="item-info">
                <strong>{product.title}</strong> — {product.artist}
                
                {/* Если этот товар редактируется — показываем инпут, иначе текст */}
                {editingId === product.id ? (
                  <span className="edit-inline">
                    <input
                      type="number"
                      value={editPriceValue}
                      onChange={(e) => setEditPriceValue(e.target.value)}
                      className="edit-input"
                      autoFocus
                    />
                    <button onClick={() => saveEdit(product)} className="save-btn">💾</button>
                    <button onClick={() => setEditingId(null)} className="cancel-btn">❌</button>
                  </span>
                ) : (
                  <span className="price">{product.price} ₽</span>
                )}
                
                <span className="stock-info"> (На складе: {product.stock || 10} шт.)</span>
              </div>

              {/* Кнопки управления (скрываем, пока идет редактирование) */}
              {isAdmin && editingId !== product.id && (
                <div className="actions">
                  <button onClick={() => startEdit(product)} className="edit-btn">Изменить</button>
                  <button onClick={() => handleDelete(product.id)} className="delete-btn">Удалить</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="stats">Всего товаров: {products.length}</p>
    </div>
  );
}

export default ProductList;
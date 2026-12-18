'use client';
import { Search, Loader2 } from 'lucide-react';

export default function SearchBar({ value, onChange, onSubmit, loading, placeholder }) {
  return (
    <form className="search-bar" role="search" onSubmit={onSubmit}>
      <Search size={18} className="search-icon" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || 'Search item code, description, item, brand/model, department, or person in charge'}
        aria-label="Search inventory"
      />
      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? <Loader2 size={16} className="spin" aria-hidden="true" /> : 'Search'}
      </button>
    </form>
  );
}

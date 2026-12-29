import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="auth card">
      <h1>404</h1>
      <p>That page does not exist.</p>
      <Link to="/">Go home</Link>
    </div>
  );
}

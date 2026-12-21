import { useLocation } from 'react-router-dom';

export function LocationDisplay() {
  const location = useLocation();
  return <p data-testid='location'>{`${location.pathname}${location.search}`}</p>;
}

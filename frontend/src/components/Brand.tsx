import { Link } from 'react-router-dom';

export function Brand() {
  return <Link to="/" className="brand" aria-label="SmartEdu — главная">
    <span className="brand-mark" aria-hidden="true"><i/><i/><i/></span>SmartEdu
  </Link>;
}

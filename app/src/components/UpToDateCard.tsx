import { useNavigate } from 'react-router-dom';
import { itemsAddedLabel } from '../lib/checkout';
import { CheckCircleIcon } from './icons';

/** The end of every way to add groceries. */
export function UpToDateCard({ addedCount }: { addedCount?: number }) {
  const navigate = useNavigate();
  return (
    <div className="card snap-added">
      <h3 className="up-to-date-title">
        <CheckCircleIcon width={24} height={24} />
        My Fridge is up to date
      </h3>
      {addedCount !== undefined && <p role="status">{itemsAddedLabel(addedCount)}</p>}
      <button type="button" className="primary-button" onClick={() => navigate('/my-fridge')}>
        Go to Fridge
      </button>
    </div>
  );
}

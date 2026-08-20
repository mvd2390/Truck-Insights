interface RowActionsProps {
  onEdit: () => void;
  onDelete: () => void;
}

export function RowActions({ onEdit, onDelete }: RowActionsProps) {
  return (
    <div className="row-actions">
      <button className="small-button" onClick={onEdit} type="button">Edit</button>
      <button className="small-button danger" onClick={onDelete} type="button">Delete</button>
    </div>
  );
}

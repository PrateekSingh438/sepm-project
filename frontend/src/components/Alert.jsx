export default function Alert({ kind = 'error', children }) {
  return children ? (
    <div className={'alert alert-' + kind} role="status">
      {children}
    </div>
  ) : null;
}

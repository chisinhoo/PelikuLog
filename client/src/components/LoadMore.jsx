// The "Load more" button under a long list. Pass loading to show "Loading..." while it waits.
export default function LoadMore({ onClick, loading = false }) {
  return (
    <div className="mt-8 flex justify-center">
      <button type="button" onClick={onClick} disabled={loading} className="btn-secondary px-8">
        {loading ? "Loading..." : "Load more"}
      </button>
    </div>
  );
}

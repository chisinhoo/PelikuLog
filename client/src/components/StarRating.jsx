// Shows 5 stars (or 10 with max={10}) and supports half stars like 4.5.
// If you pass onChange, the stars become clickable:
// the left half of a star picks .5 and the right half picks the whole number.
export default function StarRating({ value = 0, max = 5, onChange, size = "text-base" }) {
  const rating = Number(value) || 0;

  return (
    <div className={`inline-flex ${size}`} aria-label={`${rating} out of ${max} stars`}>
      {Array.from({ length: max }, (_, i) => i + 1).map((star) => {
        const fill = rating >= star ? 100 : rating >= star - 0.5 ? 50 : 0;

        return (
          <span key={star} className="relative inline-block leading-none">
            <span className="text-line">★</span>
            <span
              className="absolute inset-0 overflow-hidden whitespace-nowrap text-gold"
              style={{ width: `${fill}%` }}
            >
              ★
            </span>

            {onChange && (
              <>
                <button
                  type="button"
                  aria-label={`${star - 0.5} stars`}
                  onClick={() => onChange(star - 0.5)}
                  className="absolute inset-y-0 left-0 w-1/2"
                />
                <button
                  type="button"
                  aria-label={`${star} stars`}
                  onClick={() => onChange(star)}
                  className="absolute inset-y-0 right-0 w-1/2"
                />
              </>
            )}
          </span>
        );
      })}
    </div>
  );
}


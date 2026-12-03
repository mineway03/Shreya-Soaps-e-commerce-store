import { useState, type FormEvent } from 'react';
import { Check, Minus, Plus, Star, X } from 'lucide-react';
import type { SoapProduct } from '../types';
import { SoapVisual } from './SoapVisual';

interface ProductDetailModalProps {
  product: SoapProduct;
  onClose: () => void;
  onAddToCart: (product: SoapProduct, quantity: number) => void;
  onProductUpdated: (updated: SoapProduct) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  onProductUpdated,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewCity, setReviewCity] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);

  const handleAdd = () => {
    if (product.stock <= 0) return;
    onAddToCart(product, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1500);
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess(false);
    setSubmittingReview(true);

    try {
      const res = await fetch(`/api/products/${encodeURIComponent(product.id)}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: reviewAuthor,
          city: reviewCity,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(data.error || 'Could not submit review.');
      } else if (data.product) {
        onProductUpdated(data.product);
        setReviewAuthor('');
        setReviewCity('');
        setReviewComment('');
        setReviewRating(5);
        setReviewSuccess(true);
      }
    } catch {
      setReviewError('Network error while posting review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#E3E0D8] bg-[#FAF8F4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E3E0D8] bg-white text-[#1F2421] hover:border-[#2D4F3E] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Contiguous Purchase Module */}
        <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <SoapVisual
              product={product}
              className="aspect-[4/3] w-full rounded-xl border border-[#E3E0D8]"
            />
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#5C635E]">
              <span>Skin Suitability: {product.skinTypes.join(', ')}</span>
            </div>
          </div>

          <div className="flex flex-col lg:col-span-6">
            <p className="text-xs font-medium text-[#2D4F3E]">
              {product.category} · <span className="tabular-nums">{product.weightLabel}</span>
            </p>
            <h2
              id="pdp-title"
              className="mt-2 font-display text-2xl font-semibold text-[#1F2421] sm:text-3xl"
            >
              {product.name}
            </h2>

            <div className="mt-2 flex items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1 font-semibold text-[#1F2421] tabular-nums">
                <Star className="h-4 w-4 fill-[#C28D38] text-[#C28D38]" aria-hidden="true" />
                {product.rating.toFixed(1)}
              </span>
              <span className="text-[#5C635E] tabular-nums">
                ({product.reviewCount} verified {product.reviewCount === 1 ? 'review' : 'reviews'})
              </span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#434A45]">{product.shortDescription}</p>

            <div className="mt-6 flex items-baseline justify-between border-y border-[#E3E0D8] py-4">
              <div>
                <span className="text-2xl font-semibold text-[#1F2421] tabular-nums">
                  ₹{product.price}
                </span>
                <span className="ml-2 text-xs text-[#5C635E]">Inclusive of all taxes</span>
              </div>
              <span
                className={`text-xs font-semibold ${
                  product.stock > 5
                    ? 'text-[#2D4F3E]'
                    : product.stock > 0
                      ? 'text-[#A06224]'
                      : 'text-[#9B3B32]'
                }`}
              >
                {product.stock > 5
                  ? `In Stock (${product.stock} ready)`
                  : product.stock > 0
                    ? `Low Stock (${product.stock} left)`
                    : 'Out of Stock'}
              </span>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="inline-flex h-11 items-center rounded-lg border border-[#E3E0D8] bg-white">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="inline-flex h-11 w-10 items-center justify-center text-[#1F2421] hover:bg-[#F1EFE9] cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  className="inline-flex h-11 w-10 items-center justify-center text-[#1F2421] hover:bg-[#F1EFE9] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handleAdd}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#2D4F3E] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#213B2E] disabled:bg-[#D4CFC3] disabled:text-[#6B716D] cursor-pointer"
              >
                {addedFeedback && <Check className="h-4 w-4" aria-hidden="true" />}
                <span>
                  {product.stock <= 0
                    ? 'Currently Unavailable'
                    : addedFeedback
                      ? 'Added to Bag'
                      : `Add to Cart · ₹${product.price * quantity}`}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Ingredients, Usage & Reviews */}
        <div className="border-t border-[#E3E0D8] bg-white px-6 py-8 sm:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#1F2421]">
                Full Botanical Ingredient List
              </h3>
              <ul className="mt-3 space-y-1.5 text-sm text-[#434A45]">
                {product.fullIngredients.map((ing) => (
                  <li key={ing} className="flex items-start gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#2D4F3E]" />
                    <span>{ing}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display text-lg font-semibold text-[#1F2421]">
                Ritual & Care Notes
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#434A45]">{product.usageNotes}</p>
              <div className="mt-4 border-t border-[#F1EFE9] pt-4 text-xs text-[#5C635E]">
                <p>Key Aroma Notes: {product.keyNotes}</p>
                <p className="mt-1">Suitable For: {product.skinTypes.join(' · ')}</p>
              </div>
            </div>
          </div>

          {/* Customer Reviews & Write Review */}
          <div className="mt-10 border-t border-[#E3E0D8] pt-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h3 className="font-display text-lg font-semibold text-[#1F2421]">
                  Customer Reviews ({product.reviews.length})
                </h3>
                {product.reviews.length === 0 ? (
                  <p className="mt-3 text-sm text-[#5C635E]">
                    Be the first to share your experience with {product.name}.
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-[#F1EFE9]">
                    {product.reviews.map((rev) => (
                      <div key={rev.id} className="py-4 first:pt-0">
                        <div className="flex items-center justify-between text-xs text-[#5C635E]">
                          <span className="font-semibold text-[#1F2421]">
                            {rev.author} · {rev.city}
                          </span>
                          <span className="inline-flex items-center gap-1 font-medium text-[#1F2421] tabular-nums">
                            <Star className="h-3.5 w-3.5 fill-[#C28D38] text-[#C28D38]" />
                            {rev.rating}.0
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#434A45]">
                          {rev.comment}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSubmitReview}
                className="rounded-xl border border-[#E3E0D8] bg-[#FAF8F4] p-5 lg:col-span-5"
              >
                <h4 className="text-sm font-semibold text-[#1F2421]">Write a Customer Review</h4>
                <div className="mt-3 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      value={reviewAuthor}
                      onChange={(e) => setReviewAuthor(e.target.value)}
                      placeholder="Your name"
                      aria-label="Reviewer name"
                      className="h-10 rounded-lg border border-[#E3E0D8] bg-white px-3 text-sm text-[#1F2421] focus:border-[#2D4F3E] focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      value={reviewCity}
                      onChange={(e) => setReviewCity(e.target.value)}
                      placeholder="City"
                      aria-label="Reviewer city"
                      className="h-10 rounded-lg border border-[#E3E0D8] bg-white px-3 text-sm text-[#1F2421] focus:border-[#2D4F3E] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#5C635E]">
                    <span>Rating</span>
                    <select
                      value={reviewRating}
                      onChange={(e) => setReviewRating(Number(e.target.value))}
                      aria-label="Review star rating"
                      className="h-9 rounded-lg border border-[#E3E0D8] bg-white px-2.5 text-xs font-medium text-[#1F2421]"
                    >
                      <option value={5}>5 Stars — Loved it</option>
                      <option value={4}>4 Stars — Very good</option>
                      <option value={3}>3 Stars — Good</option>
                      <option value={2}>2 Stars — Fair</option>
                      <option value={1}>1 Star — Needs work</option>
                    </select>
                  </div>
                  <textarea
                    required
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="How did your skin feel after using this bar?"
                    aria-label="Review comment"
                    className="w-full rounded-lg border border-[#E3E0D8] bg-white p-3 text-sm text-[#1F2421] focus:border-[#2D4F3E] focus:outline-none"
                  />
                  {reviewError && <p className="text-xs text-[#9B3B32]">{reviewError}</p>}
                  {reviewSuccess && (
                    <p className="text-xs font-medium text-[#2D4F3E]">
                      Thank you — your review is now published.
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="h-10 w-full rounded-lg bg-[#2D4F3E] text-xs font-semibold text-white hover:bg-[#213B2E] disabled:opacity-60 cursor-pointer"
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

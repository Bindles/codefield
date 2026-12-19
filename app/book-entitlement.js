/**
 * Book Studio is the one paid surface in Codefield. Billing is intentionally
 * not wired yet: the feature is free during preview, but every entry point
 * asks this module instead of hard-coding the current price or availability.
 * A future account/checkout layer only needs to replace `readLocalEntitlement`.
 */

export const BOOK_FEATURE = 'book-studio';
export const BOOK_ENTITLEMENT_KEY = 'codefield.books.entitlement.v1';

function readLocalEntitlement() {
  try {
    const value = JSON.parse(localStorage.getItem(BOOK_ENTITLEMENT_KEY) || 'null');
    return value === true || value?.enabled === true;
  } catch {
    return false;
  }
}

export function bookEntitlement() {
  const licensed = readLocalEntitlement();
  return {
    feature: BOOK_FEATURE,
    allowed: true,
    licensed,
    freePreview: !licensed,
    label: licensed ? 'Book Studio' : 'Free preview',
    detail: licensed ? 'Your Book Studio access is enabled.' : 'Book import and the full Studio are free during preview.'
  };
}

export function canUseBookStudio() {
  return bookEntitlement().allowed;
}

export function canImportBooks() {
  return canUseBookStudio();
}


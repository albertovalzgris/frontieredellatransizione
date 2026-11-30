// Svelte action for the mobile bottom sheets: closes on a tap outside the sheet
// or on a downward swipe that starts while the content is scrolled to the top.
// It does nothing on desktop.

interface BottomSheetOptions {
	onClose: () => void;
	// Selector of the element that scrolls inside the sheet (defaults to the sheet itself)
	scroller?: string;
}

const MOBILE_QUERY = '(max-width: 480px)';
const CLOSE_DISTANCE = 80; // px the sheet must be dragged down to close
const ANIMATION_MS = 200;

export function bottomSheet(node: HTMLElement, options: BottomSheetOptions) {
	let { onClose, scroller } = options;
	const mobile = window.matchMedia(MOBILE_QUERY);

	let startY: number | null = null;
	let dragDistance = 0;

	const scrollElement = () =>
		(scroller ? node.querySelector<HTMLElement>(scroller) : node) ?? node;

	function handlePointerDown(event: PointerEvent) {
		if (!mobile.matches) return;
		if (!node.contains(event.target as Node)) onClose();
	}

	function handleTouchStart(event: TouchEvent) {
		// Elements marked data-sheet-ignore (e.g. the filter wheels) keep their own swipe
		const ownsSwipe = (event.target as Element).closest?.('[data-sheet-ignore]');
		if (!mobile.matches || ownsSwipe || scrollElement().scrollTop > 0) {
			startY = null;
			return;
		}
		startY = event.touches[0].clientY;
		dragDistance = 0;
		node.style.transition = 'none';
	}

	function handleTouchMove(event: TouchEvent) {
		if (startY === null) return;
		dragDistance = Math.max(0, event.touches[0].clientY - startY);
		if (dragDistance > 0) {
			// Move the sheet with the finger instead of scrolling the page
			node.style.transform = `translateY(${dragDistance}px)`;
			if (event.cancelable) event.preventDefault();
		}
	}

	function handleTouchEnd() {
		if (startY === null) return;
		startY = null;
		node.style.transition = `transform ${ANIMATION_MS}ms ease-out`;

		if (dragDistance > CLOSE_DISTANCE) {
			node.style.transform = 'translateY(100%)';
			setTimeout(() => {
				onClose();
				// Reset for sheets that stay in the page while hidden
				node.style.transform = '';
				node.style.transition = '';
			}, ANIMATION_MS);
		} else {
			node.style.transform = '';
		}
	}

	document.addEventListener('pointerdown', handlePointerDown);
	node.addEventListener('touchstart', handleTouchStart, { passive: true });
	node.addEventListener('touchmove', handleTouchMove, { passive: false });
	node.addEventListener('touchend', handleTouchEnd);
	node.addEventListener('touchcancel', handleTouchEnd);

	return {
		update(newOptions: BottomSheetOptions) {
			({ onClose, scroller } = newOptions);
		},
		destroy() {
			document.removeEventListener('pointerdown', handlePointerDown);
			node.removeEventListener('touchstart', handleTouchStart);
			node.removeEventListener('touchmove', handleTouchMove);
			node.removeEventListener('touchend', handleTouchEnd);
			node.removeEventListener('touchcancel', handleTouchEnd);
		}
	};
}

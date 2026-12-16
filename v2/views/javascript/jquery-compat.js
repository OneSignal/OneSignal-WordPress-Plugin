// semantic-ui.js calls jQuery functions that jQuery 3 and jQuery 4 removed.
(function ($) {
	if (typeof $.isFunction !== 'function') {
		$.isFunction = function (obj) {
			return typeof obj === 'function' && typeof obj.nodeType !== 'number' && typeof obj.item !== 'function';
		};
	}
	if (typeof $.isArray !== 'function') {
		$.isArray = Array.isArray;
	}
	if (typeof $.isWindow !== 'function') {
		$.isWindow = function (obj) {
			return obj != null && obj === obj.window;
		};
	}
	if (typeof $.trim !== 'function') {
		$.trim = function (text) {
			return text == null ? '' : (text + '').replace(/^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g, '');
		};
	}
	if (typeof $.fn.andSelf !== 'function') {
		$.fn.andSelf = $.fn.addBack;
	}
	if (typeof $.fn.size !== 'function') {
		$.fn.size = function () {
			return this.length;
		};
	}
})(jQuery);

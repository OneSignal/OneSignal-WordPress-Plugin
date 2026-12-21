(function () {
  let subscribe = wp.data.subscribe;
  let select = wp.data.select;
  let dispatch = wp.data.dispatch;
  let __ = wp.i18n.__;
  let sprintf = wp.i18n.sprintf;

  let wasSaving = false;

  subscribe(function () {
    let editor = select("core/editor");
    if (!editor) return;

    let isSaving = editor.isSavingPost();
    let isAutosave = editor.isAutosavingPost();
    let isSavingMetaBoxes = wp.data.select("core/edit-post")?.isSavingMetaBoxes() ?? false;
    let isSavingNonAutosave = (isSaving && !isAutosave) || isSavingMetaBoxes;

    // Detect the moment a non-autosave save transitions from in-progress to complete
    if (wasSaving && !isSavingNonAutosave) {
      wasSaving = false;
      fetchAndDisplayNotice();
    }

    if (isSavingNonAutosave) {
      wasSaving = true;
    }
  });

  function buildDashboardUrl(notificationId) {
    let appId = onesignalNotice.appId;
    if (!appId || !notificationId) return "";
    return (
      "https://dashboard.onesignal.com/apps/" +
      encodeURIComponent(appId) +
      "/push/" +
      encodeURIComponent(notificationId)
    );
  }

  function fetchAndDisplayNotice() {
    let postId = select("core/editor").getCurrentPostId();
    let body = new URLSearchParams({
      action: "onesignal_get_send_notice",
      nonce: onesignalNotice.nonce,
      post_id: postId,
    });

    fetch(onesignalNotice.ajaxUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      credentials: "same-origin",
    })
      .then(function (r) {
        return r.json();
      })
      .then(function (response) {
        if (!response.success || !response.data) return;

        let status = response.data.status;
        let detail = response.data.detail;
        let dashboardUrl = buildDashboardUrl(detail);
        let type, message, actions;

        if (status === "success") {
          type = "success";
          message = "OneSignal: " + __("Push notification sent successfully.", "onesignal-free-web-push-notifications");
          actions = dashboardUrl
            ? [
                {
                  label: __("View in OneSignal Dashboard", "onesignal-free-web-push-notifications"),
                  onClick: function () {
                    window.open(dashboardUrl, "_blank", "noopener,noreferrer");
                  },
                },
              ]
            : [];
        } else if (status === "scheduled") {
          type = "info";
          message =
            "OneSignal: " +
            __("Push notification scheduled.", "onesignal-free-web-push-notifications") +
            " " +
            __("If you change the scheduled post time, title, or slug in WordPress, the existing notification will be cancelled and a new one created.", "onesignal-free-web-push-notifications");
          actions = dashboardUrl
            ? [
                {
                  label: __("View scheduled notification in OneSignal Dashboard", "onesignal-free-web-push-notifications"),
                  onClick: function () {
                    window.open(dashboardUrl, "_blank", "noopener,noreferrer");
                  },
                },
              ]
            : [];
        } else if (status === "warning") {
          type = "warning";
          /* translators: %s: reason the notification was not sent */
          message = "OneSignal: " + sprintf(__("Push notification not sent: %s", "onesignal-free-web-push-notifications"), detail);
          actions = [];
        } else {
          type = "error";
          /* translators: %s: error message from the OneSignal API */
          message = "OneSignal: " + sprintf(__("Push notification failed to send: %s", "onesignal-free-web-push-notifications"), detail);
          actions = [];
        }

        dispatch("core/notices").createNotice(type, message, {
          id: "onesignal-send-notice",
          isDismissible: true,
          actions: actions,
        });
      })
      .catch(function () {
        // Silently ignore network errors
      });
  }
})();

"use strict";

(function initReleaseDataBridge() {
  const originalFetch = window.fetch.bind(window);
  let currentPromise;

  function expectedDataRelease() {
    return String(
      document.querySelector('meta[name="selo-compatible-data-release"]')?.content || ""
    ).trim();
  }

  function incompatiblePointer(pointer, expectedRelease) {
    window.dispatchEvent(new CustomEvent("consumer-data-error", {
      detail: {
        consumer: "painel_selo",
        release: pointer.release_id,
        expectedRelease,
        reason: "incompatible_data_release"
      }
    }));
    return {
      ...pointer,
      files: {},
      enforce_release_closure: true,
      compatibility_error: "incompatible_data_release",
      expected_release_id: expectedRelease
    };
  }

  function normalizeKey(value) {
    return String(value || "").replace(/^\.\//, "").split("?", 1)[0];
  }

  function current() {
    if (!currentPromise) {
      currentPromise = originalFetch("data/current.json", { cache: "no-store" })
        .then((response) => response.ok ? response.json() : null)
        .then((pointer) => {
          if (!pointer || pointer.consumer_id !== "painel_selo" || !pointer.local_activation) return null;
          const expectedRelease = expectedDataRelease();
          if (expectedRelease && pointer.release_id !== expectedRelease) {
            return incompatiblePointer(pointer, expectedRelease);
          }
          return pointer;
        })
        .catch(() => null);
    }
    return currentPromise;
  }

  function closedResponse(key, pointer, reason) {
    window.dispatchEvent(new CustomEvent("consumer-data-error", {
      detail: {
        consumer: "painel_selo",
        key,
        release: pointer?.release_id || null,
        reason
      }
    }));
    return new Response(
      JSON.stringify({ error: "release_data_unavailable", key, reason }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  async function decodePublicEncoding(response) {
    const payload = await response.json();
    if (payload?.format !== "pcj-columnar-v1") return response;
    if (!Array.isArray(payload.columns) || !Array.isArray(payload.rows)) {
      throw new Error("Formato pcj-columnar-v1 inválido.");
    }
    const records = payload.rows.map((values) => Object.fromEntries(
      payload.columns.map((column, index) => [column, values[index]])
    ));
    return new Response(JSON.stringify(records), {
      status: response.status,
      statusText: response.statusText,
      headers: { "Content-Type": "application/json" }
    });
  }

  window.fetch = async function releaseAwareFetch(input, init) {
    if (typeof input !== "string") return originalFetch(input, init);
    const key = normalizeKey(input);
    if (!key.startsWith("data/") || key === "data/current.json" || key.startsWith("data/releases/")) {
      return originalFetch(input, init);
    }
    const pointer = await current();
    if (pointer?.compatibility_error) {
      return closedResponse(key, pointer, pointer.compatibility_error);
    }
    const mapped = pointer?.files?.[key];
    if (!mapped) {
      return pointer?.enforce_release_closure
        ? closedResponse(key, pointer, "loader_key_not_allowlisted")
        : originalFetch(input, init);
    }
    const response = await originalFetch(`data/${mapped}`, init);
    if (response.ok) {
      return key === "data/fato_municipio_atividade_pontuada.json"
        || key === "data/comparativo_municipio_atividade.json"
        ? decodePublicEncoding(response)
        : response;
    }
    return pointer?.enforce_release_closure
      ? closedResponse(key, pointer, `release_artifact_http_${response.status}`)
      : originalFetch(input, init);
  };

  window.SeloReleaseData = Object.freeze({ current, expectedDataRelease });
})();

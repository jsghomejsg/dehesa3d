(() => {
  const cfg = window.DEHESA_SOS_CONFIG;
  const {
    isValidCardId,
    isValidPin,
    cleanText,
    cleanPhone,
    cleanBlood,
    hashPin
  } = window.SosCrypto;

  firebase.initializeApp(cfg.firebase);
  const db = firebase.firestore();

  const els = {
    statusBanner: document.getElementById("status-banner"),
    viewLoading: document.getElementById("view-loading"),
    viewError: document.getElementById("view-error"),
    errorMessage: document.getElementById("error-message"),
    viewEmergency: document.getElementById("view-emergency"),
    viewActivate: document.getElementById("view-activate"),
    viewEdit: document.getElementById("view-edit"),

    // Emergencia
    emAlias: document.getElementById("em-alias"),
    emBlood: document.getElementById("em-blood"),
    emAllergies: document.getElementById("em-allergies"),
    emConditions: document.getElementById("em-conditions"),
    emNotes: document.getElementById("em-notes"),
    emContact1: document.getElementById("em-contact-1"),
    emContact2: document.getElementById("em-contact-2"),
    btnWhatsappGps: document.getElementById("btn-whatsapp-gps"),
    btnOpenEdit: document.getElementById("btn-open-edit"),

    // Activación
    formActivate: document.getElementById("form-activate"),
    actAlias: document.getElementById("act-alias"),
    actBlood: document.getElementById("act-blood"),
    actAllergies: document.getElementById("act-allergies"),
    actConditions: document.getElementById("act-conditions"),
    actC1Name: document.getElementById("act-c1-name"),
    actC1Phone: document.getElementById("act-c1-phone"),
    actC2Name: document.getElementById("act-c2-name"),
    actC2Phone: document.getElementById("act-c2-phone"),
    actNotes: document.getElementById("act-notes"),
    actPin: document.getElementById("act-pin"),
    actPinConfirm: document.getElementById("act-pin-confirm"),
    actConsentRgpd: document.getElementById("act-consent-rgpd"),
    actConsentOwner: document.getElementById("act-consent-owner"),
    btnSubmitActivate: document.getElementById("btn-submit-activate"),

    // Edición y reseteo
    btnBackEmergency: document.getElementById("btn-back-emergency"),
    editAuthBox: document.getElementById("edit-auth-box"),
    formVerifyPin: document.getElementById("form-verify-pin"),
    editPinInput: document.getElementById("edit-pin-input"),
    editFormBox: document.getElementById("edit-form-box"),
    formEditData: document.getElementById("form-edit-data"),
    editAlias: document.getElementById("edit-alias"),
    editBlood: document.getElementById("edit-blood"),
    editAllergies: document.getElementById("edit-allergies"),
    editConditions: document.getElementById("edit-conditions"),
    editC1Name: document.getElementById("edit-c1-name"),
    editC1Phone: document.getElementById("edit-c1-phone"),
    editC2Name: document.getElementById("edit-c2-name"),
    editC2Phone: document.getElementById("edit-c2-phone"),
    editNotes: document.getElementById("edit-notes"),
    editNewPin: document.getElementById("edit-new-pin"),
    btnResetCard: document.getElementById("btn-reset-card"),

    // Modal legal
    legalModal: document.getElementById("legal-modal"),
    legalBackdrop: document.getElementById("legal-backdrop"),
    legalTitle: document.getElementById("legal-title"),
    legalBody: document.getElementById("legal-body"),
    btnCloseLegal: document.getElementById("btn-close-legal")
  };

  let currentId = "";
  let currentDocRef = null;
  let currentData = null;
  let verifiedPinHash = "";
  let cachedCoordsText = "";
  let gpsInProgress = false;

  function showBanner(message, type = "error") {
    els.statusBanner.textContent = message;
    els.statusBanner.className = `banner ${type === "success" ? "banner-success" : "banner-error"}`;
    els.statusBanner.classList.remove("hidden");
  }

  function hideBanner() {
    els.statusBanner.classList.add("hidden");
    els.statusBanner.textContent = "";
  }

  function showView(viewName) {
    [els.viewLoading, els.viewError, els.viewEmergency, els.viewActivate, els.viewEdit].forEach((v) => {
      v.classList.add("hidden");
    });

    if (viewName === "loading") els.viewLoading.classList.remove("hidden");
    if (viewName === "error") els.viewError.classList.remove("hidden");
    if (viewName === "emergency") els.viewEmergency.classList.remove("hidden");
    if (viewName === "activate") els.viewActivate.classList.remove("hidden");
    if (viewName === "edit") els.viewEdit.classList.remove("hidden");
  }

  function formatTelHref(phone) {
    const digits = (phone || "").replace(/[^0-9+]/g, "");
    return digits ? `tel:${digits}` : "tel:112";
  }

  function formatWhatsappPhone(phone) {
    let digits = (phone || "").replace(/[^0-9]/g, "");
    if (!digits) return "";
    if (digits.startsWith("00")) {
      digits = digits.slice(2);
    }
    if (/^[67][0-9]{8}$/.test(digits)) {
      digits = "34" + digits;
    }
    return digits;
  }

  function renderContactCard(container, name, phone, labelPrefix) {
    container.innerHTML = "";
    const info = document.createElement("div");
    info.className = "contact-info";

    const strong = document.createElement("strong");
    strong.textContent = name || labelPrefix;

    const span = document.createElement("span");
    span.textContent = phone || "Sin teléfono";

    info.appendChild(strong);
    info.appendChild(span);

    const callBtn = document.createElement("a");
    callBtn.className = "btn btn-small";
    callBtn.href = formatTelHref(phone);
    callBtn.textContent = "Llamar";

    container.appendChild(info);
    container.appendChild(callBtn);
  }

  function buildWhatsappUrl(alias, phone1, coordsText) {
    const baseText = `AVISO SOS (${cfg.brandName}) - Ficha: ${alias || "Activa"}.`;
    const cleanWaPhone = formatWhatsappPhone(phone1);
    const msg = `${baseText} ${coordsText} Enlace ficha: ${window.location.href}`;
    const encoded = encodeURIComponent(msg);
    return cleanWaPhone
      ? `https://wa.me/${cleanWaPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
  }

  function openWhatsappLink(url) {
    const link = document.createElement("a");
    link.href = url;
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function formatMapsText(pos) {
    const lat = pos.coords.latitude.toFixed(6);
    const lng = pos.coords.longitude.toFixed(6);
    return `Mi ubicación aproximada: https://maps.google.com/?q=${lat},${lng}`;
  }

  function requestGpsAsync(onFinished) {
    if (!navigator.geolocation) {
      onFinished("Ubicación no disponible en este dispositivo.");
      return;
    }

    let settled = false;
    let watchId = null;

    const finishOnce = (text) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (watchId !== null) {
        try {
          navigator.geolocation.clearWatch(watchId);
        } catch (_) {}
      }
      onFinished(text);
    };

    const timer = setTimeout(() => {
      finishOnce("No se pudo obtener la ubicación GPS a tiempo.");
    }, 9000);

    try {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const text = formatMapsText(pos);
          cachedCoordsText = text;
          finishOnce(text);
        },
        () => {},
        { enableHighAccuracy: false, timeout: 9000, maximumAge: 60000 }
      );
    } catch (_) {}

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const text = formatMapsText(pos);
        cachedCoordsText = text;
        finishOnce(text);
      },
      (err) => {
        if (err && err.code === 1) {
          finishOnce("Permiso de ubicación denegado en el navegador.");
        } else {
          // Segundo intento con precisión estándar y caché admitida
          navigator.geolocation.getCurrentPosition(
            (pos2) => {
              const text = formatMapsText(pos2);
              cachedCoordsText = text;
              finishOnce(text);
            },
            (err2) => {
              if (err2 && err2.code === 1) {
                finishOnce("Permiso de ubicación denegado en el navegador.");
              } else {
                finishOnce("No se pudo obtener la ubicación GPS.");
              }
            },
            { enableHighAccuracy: false, timeout: 7000, maximumAge: 120000 }
          );
        }
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 15000 }
    );
  }

  function setupWhatsappGpsButton(alias, phone1) {
    const defaultLabel = "Enviar ubicación GPS por WhatsApp";
    els.btnWhatsappGps.textContent = defaultLabel;
    els.btnWhatsappGps.href = buildWhatsappUrl(
      alias,
      phone1,
      cachedCoordsText || "Ubicación pendiente de obtener."
    );

    els.btnWhatsappGps.onclick = (e) => {
      e.preventDefault();

      if (cachedCoordsText) {
        openWhatsappLink(buildWhatsappUrl(alias, phone1, cachedCoordsText));
        return;
      }

      if (gpsInProgress) return;
      gpsInProgress = true;
      els.btnWhatsappGps.textContent = "Obteniendo ubicación GPS...";

      requestGpsAsync((coordsText) => {
        gpsInProgress = false;
        els.btnWhatsappGps.textContent = defaultLabel;

        if (coordsText.includes("denegado")) {
          showBanner(
            "El navegador tiene bloqueada la ubicación. Activa Localización en los ajustes del móvil/navegador para mandar el mapa.",
            "error"
          );
        }

        openWhatsappLink(buildWhatsappUrl(alias, phone1, coordsText));
      });
    };
  }

  function renderEmergency(data) {
    els.emAlias.textContent = data.alias || "Ficha activa";
    els.emBlood.textContent = data.blood || "No especificado";
    els.emAllergies.textContent = data.allergies || "No especificadas";
    els.emConditions.textContent = data.conditions || "No especificadas";
    els.emNotes.textContent = data.notes || "Sin notas adicionales";

    renderContactCard(
      els.emContact1,
      data.contact1Name,
      data.contact1Phone,
      "Contacto principal"
    );

    if (data.contact2Name || data.contact2Phone) {
      els.emContact2.classList.remove("hidden");
      renderContactCard(
        els.emContact2,
        data.contact2Name,
        data.contact2Phone,
        "Contacto secundario"
      );
    } else {
      els.emContact2.classList.add("hidden");
      els.emContact2.innerHTML = "";
    }

    setupWhatsappGpsButton(data.alias, data.contact1Phone);
    showView("emergency");

    // Intenta precargar ubicación en segundo plano si ya hay permiso concedido
    if (!cachedCoordsText && navigator.geolocation && navigator.permissions?.query) {
      navigator.permissions.query({ name: "geolocation" }).then((status) => {
        if (status.state === "granted") {
          requestGpsAsync((text) => {
            if (text.startsWith("Mi ubicación aproximada:")) {
              cachedCoordsText = text;
              els.btnWhatsappGps.href = buildWhatsappUrl(data.alias, data.contact1Phone, text);
            }
          });
        }
      }).catch(() => {});
    }
  }

  async function loadCard() {
    hideBanner();
    showView("loading");

    const params = new URLSearchParams(window.location.search);
    const rawId = (params.get("id") || "").trim();

    if (!isValidCardId(rawId)) {
      els.errorMessage.textContent =
        "El identificador de la ficha no es válido. Comprueba que el enlace incluya un código correcto (?id=...).";
      showView("error");
      return;
    }

    currentId = rawId;
    currentDocRef = db.collection(cfg.collectionName).doc(currentId);

    try {
      const snap = await currentDocRef.get();
      if (!snap.exists || !snap.data()?.active) {
        currentData = null;
        showView("activate");
        return;
      }

      currentData = snap.data();
      renderEmergency(currentData);
    } catch (err) {
      els.errorMessage.textContent =
        "No se ha podido consultar la ficha en este momento. Revisa tu conexión e inténtalo de nuevo.";
      showView("error");
    }
  }

  // ACTIVACIÓN
  els.formActivate.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideBanner();

    const alias = cleanText(els.actAlias.value, 60);
    const blood = cleanBlood(els.actBlood.value);
    const allergies = cleanText(els.actAllergies.value, 140);
    const conditions = cleanText(els.actConditions.value, 220);
    const contact1Name = cleanText(els.actC1Name.value, 60);
    const contact1Phone = cleanPhone(els.actC1Phone.value, 25);
    const contact2Name = cleanText(els.actC2Name.value, 60);
    const contact2Phone = cleanPhone(els.actC2Phone.value, 25);
    const notes = cleanText(els.actNotes.value, 160);
    const pin = els.actPin.value.trim();
    const pinConfirm = els.actPinConfirm.value.trim();

    if (!alias) {
      return showBanner("Indica un alias o nombre visible.");
    }
    if (!contact1Name || !contact1Phone) {
      return showBanner("El contacto de emergencia 1 y su teléfono son obligatorios.");
    }
    if (!isValidPin(pin)) {
      return showBanner("El PIN debe tener entre 4 y 6 números.");
    }
    if (pin !== pinConfirm) {
      return showBanner("Los dos PIN introducidos no coinciden.");
    }
    if (!els.actConsentRgpd.checked || !els.actConsentOwner.checked) {
      return showBanner("Debes aceptar las dos casillas de consentimiento y titularidad para activar la ficha.");
    }

    els.btnSubmitActivate.disabled = true;
    els.btnSubmitActivate.textContent = "Guardando...";

    try {
      const pinHash = await hashPin(pin);
      const payload = {
        active: true,
        alias,
        blood,
        allergies,
        conditions,
        contact1Name,
        contact1Phone,
        contact2Name,
        contact2Phone,
        notes,
        pinHash,
        consentRgpd: true,
        consentOwner: true,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      await currentDocRef.set(payload, { merge: false });
      currentData = payload;
      els.formActivate.reset();
      showBanner("Ficha activada correctamente.", "success");
      renderEmergency(currentData);
    } catch (err) {
      showBanner("No se pudo guardar la ficha. Comprueba las reglas de Firestore o tu conexión.");
    } finally {
      els.btnSubmitActivate.disabled = false;
      els.btnSubmitActivate.textContent = "Guardar y activar ficha";
    }
  });

  // ABRIR GESTIÓN / EDICIÓN
  els.btnOpenEdit.addEventListener("click", () => {
    hideBanner();
    verifiedPinHash = "";
    els.editPinInput.value = "";
    els.editNewPin.value = "";
    els.editFormBox.classList.add("hidden");
    els.editAuthBox.classList.remove("hidden");
    showView("edit");
  });

  els.btnBackEmergency.addEventListener("click", () => {
    hideBanner();
    if (currentData && currentData.active) {
      renderEmergency(currentData);
    } else {
      showView("activate");
    }
  });

  // VERIFICAR PIN
  els.formVerifyPin.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideBanner();

    const pin = els.editPinInput.value.trim();
    if (!isValidPin(pin)) {
      return showBanner("Introduce un PIN válido de 4 a 6 números.");
    }

    const inputHash = await hashPin(pin);
    if (!currentData || inputHash !== currentData.pinHash) {
      return showBanner("PIN incorrecto.");
    }

    verifiedPinHash = inputHash;
    els.editAlias.value = currentData.alias || "";
    els.editBlood.value = currentData.blood || "";
    els.editAllergies.value = currentData.allergies || "";
    els.editConditions.value = currentData.conditions || "";
    els.editC1Name.value = currentData.contact1Name || "";
    els.editC1Phone.value = currentData.contact1Phone || "";
    els.editC2Name.value = currentData.contact2Name || "";
    els.editC2Phone.value = currentData.contact2Phone || "";
    els.editNotes.value = currentData.notes || "";
    els.editNewPin.value = "";

    els.editAuthBox.classList.add("hidden");
    els.editFormBox.classList.remove("hidden");
  });

  // GUARDAR EDICIÓN
  els.formEditData.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideBanner();

    if (!verifiedPinHash || !currentData || verifiedPinHash !== currentData.pinHash) {
      return showBanner("Sesión de PIN no válida. Vuelve a introducir tu PIN.");
    }

    const alias = cleanText(els.editAlias.value, 60);
    const blood = cleanBlood(els.editBlood.value);
    const allergies = cleanText(els.editAllergies.value, 140);
    const conditions = cleanText(els.editConditions.value, 220);
    const contact1Name = cleanText(els.editC1Name.value, 60);
    const contact1Phone = cleanPhone(els.editC1Phone.value, 25);
    const contact2Name = cleanText(els.editC2Name.value, 60);
    const contact2Phone = cleanPhone(els.editC2Phone.value, 25);
    const notes = cleanText(els.editNotes.value, 160);
    const newPin = els.editNewPin.value.trim();

    if (!alias) {
      return showBanner("El alias o nombre visible es obligatorio.");
    }
    if (!contact1Name || !contact1Phone) {
      return showBanner("El contacto de emergencia 1 y su teléfono son obligatorios.");
    }

    let nextPinHash = verifiedPinHash;
    if (newPin) {
      if (!isValidPin(newPin)) {
        return showBanner("El nuevo PIN debe tener entre 4 y 6 números.");
      }
      nextPinHash = await hashPin(newPin);
    }

    try {
      const updatedPayload = {
        ...currentData,
        active: true,
        alias,
        blood,
        allergies,
        conditions,
        contact1Name,
        contact1Phone,
        contact2Name,
        contact2Phone,
        notes,
        pinHash: nextPinHash,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      await currentDocRef.set(updatedPayload, { merge: false });
      currentData = updatedPayload;
      verifiedPinHash = nextPinHash;
      showBanner("Datos actualizados correctamente.", "success");
      renderEmergency(currentData);
    } catch (err) {
      showBanner("No se pudieron guardar los cambios.");
    }
  });

  // RESETEO ILIMITADO (BORRA DATOS Y DEJA LIBRE PARA REACTIVAR)
  els.btnResetCard.addEventListener("click", async () => {
    hideBanner();

    if (!verifiedPinHash || !currentData || verifiedPinHash !== currentData.pinHash) {
      return showBanner("Verifica primero tu PIN para resetear la ficha.");
    }

    const confirmed = window.confirm(
      "¿Seguro que quieres borrar todos los datos y resetear esta ficha? Quedará lista para configurarse de nuevo."
    );
    if (!confirmed) return;

    try {
      await currentDocRef.delete();
      currentData = null;
      verifiedPinHash = "";
      els.formActivate.reset();
      showBanner("Ficha reseteada y datos borrados. Ya puedes configurarla de nuevo.", "success");
      showView("activate");
    } catch (err) {
      showBanner("No se pudo resetear la ficha. Inténtalo de nuevo.");
    }
  });

  // MODAL LEGAL
  function openLegal(key) {
    const doc = window.SosLegal.getDoc(key);
    els.legalTitle.textContent = doc.title;
    els.legalBody.innerHTML = doc.html;
    els.legalModal.classList.remove("hidden");
  }

  function closeLegal() {
    els.legalModal.classList.add("hidden");
  }

  document.querySelectorAll("[data-legal]").forEach((btn) => {
    btn.addEventListener("click", () => openLegal(btn.getAttribute("data-legal")));
  });
  els.btnCloseLegal.addEventListener("click", closeLegal);
  els.legalBackdrop.addEventListener("click", closeLegal);

  loadCard();
})();

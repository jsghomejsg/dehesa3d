window.SosLegal = (() => {
  const cfg = window.DEHESA_SOS_CONFIG || {};
  const brand = cfg.brandName || "DEHESA3DSOS";
  const email = cfg.contactEmail || "[PENDIENTE_CORREO]";
  const domain = cfg.domain || "https://dehesa3d.es/";

  const texts = {
    privacy: {
      title: "Política de Privacidad (RGPD / LOPDGDD)",
      html: `
        <h3>1. Responsable del tratamiento</h3>
        <p>El responsable de los datos introducidos en las fichas de <strong>${brand}</strong> es el titular de <strong>${domain}</strong>. Para consultas de privacidad o ejercicio de derechos puedes escribir a: <strong>${email}</strong>.</p>

        <h3>2. Finalidad y base jurídica</h3>
        <p>Los datos médicos básicos y contactos de emergencia se almacenan únicamente para mostrarse cuando se lee o escanea la etiqueta NFC asociada al identificador de la ficha ante una posible incidencia o emergencia. La base jurídica es el <strong>consentimiento explícito</strong> del titular (art. 6.1.a y art. 9.2.a del RGPD).</p>

        <h3>3. Categorías de datos y minimización</h3>
        <p>Solo se solicitan los campos estrictamente necesarios (alias o nombre visible, grupo sanguíneo, alergias, condiciones médicas/medicación, contactos de emergencia y una nota breve). Se recomienda evitar datos innecesarios y utilizar un PIN de 4 a 6 dígitos para proteger la gestión de la ficha.</p>

        <h3>4. Acceso a la ficha</h3>
        <p>Cualquier persona que lea el enlace de la etiqueta NFC podrá consultar la información activa de emergencia de esa ficha concreta, con el fin de prestar ayuda o contactar con el aviso designado. Para editar o borrar los datos se requiere el PIN configurado.</p>

        <h3>5. Derechos y borrado ilimitado</h3>
        <p>Puedes modificar tus datos o <strong>resetear la ficha y borrar su contenido</strong> en cualquier momento desde la opción de gestión con tu PIN, cuantas veces desees, así como solicitar información o supresión a través de <strong>${email}</strong>.</p>
      `
    },
    notice: {
      title: "Aviso Legal y Emergencias (112)",
      html: `
        <h3>Aviso importante sobre emergencias</h3>
        <p><strong>${brand}</strong> es un soporte informativo de consulta rápida mediante etiqueta NFC y <strong>no sustituye a los servicios de emergencia</strong>. En caso de emergencia médica, accidente o peligro grave, llama siempre al <strong>112</strong> (o al número de emergencias correspondiente).</p>

        <h3>Uso del enlace de ubicación</h3>
        <p>La función de ubicación por WhatsApp abre un mensaje preparado con las coordenadas que el dispositivo del usuario que presta ayuda pueda obtener en ese momento, dependiendo de la cobertura, permisos de ubicación y disponibilidad de red.</p>

        <h3>Condiciones de uso</h3>
        <p>El usuario es responsable de mantener actualizados sus datos, custodiar su PIN y contar con la autorización de las personas añadidas como contacto de emergencia.</p>
      `
    }
  };

  function getDoc(key) {
    return texts[key] || texts.notice;
  }

  return { getDoc };
})();

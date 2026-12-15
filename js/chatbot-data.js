/* ============================================================
   EX — Cerebro del chatbot de ExBoarD
   Edita este archivo para cambiar respuestas: cada entrada tiene
   "keywords" (palabras/frases que activan la respuesta),
   "answer" (texto) y "links" opcionales [{label, href}].
   No necesita claves ni servidor.
   ============================================================ */
window.EX_CHATBOT = {
  name: "EX",
  greeting: "¡Hola! Soy EX, el asistente de ExBoarD 🎮 Pregúntame por sus redes, directos, descargas, la tienda o la optimización de PC.",
  fallback: "Esa todavía no me la sé 😅 La dejé anotada para que ExBoarD la revise y me enseñe la respuesta. Mientras tanto, pregúntale en sus redes o prueba los botones de abajo.",
  fallbackLinks: [
    { label: "Ver redes", href: "#redes" },
    { label: "TikTok @exboard_", href: "https://www.tiktok.com/@exboard_" }
  ],
  quickReplies: ["¿Quién es ExBoarD?", "¿Cuándo hace directos?", "Descargar Opti PollRate", "Optimización de PC", "Ver la tienda"],
  intents: [
    {
      keywords: ["quien es", "quién es", "exboard", "bio", "sobre ti", "presentate", "streamer"],
      answer: "ExBoarD es streamer y gamer, proplayer competitivo de Warzone. Sube videos diarios en español: gameplay, debates, tips y clases, y hace directos casi siempre en TikTok.",
      links: [{ label: "Conócelo más", href: "#bio" }, { label: "Últimos videos", href: "#noticias" }]
    },
    {
      keywords: ["redes", "tiktok", "instagram", "youtube", "facebook", "seguir", "sigueme", "cuentas", "usuario", "arroba"],
      answer: "Encuéntralo como @exboard_ en TikTok e Instagram, ExBoarD en YouTube y Facebook, exboard en Twitch y Kick, y alfonzo202 en Discord. Todos los enlaces están en la sección de redes.",
      links: [{ label: "Ir a redes", href: "#redes" }, { label: "TikTok", href: "https://www.tiktok.com/@exboard_" }, { label: "YouTube", href: "https://www.youtube.com/@ExBoarD" }]
    },
    {
      keywords: ["discord", "servidor", "comunidad discord", "alfonzo202"],
      answer: "¡Claro! 🎮 En Discord es alfonzo202. Agrégalo con ese usuario o entra directo a su servidor con el enlace.",
      links: [{ label: "Unirme al servidor Discord", href: "https://discord.gg/UF9n665pkH" }, { label: "Ir a redes", href: "#redes" }]
    },
    {
      keywords: ["directo", "directos", "live", "stream", "transmite", "twitch", "kick", "cuando juega", "horario"],
      answer: "Directos diarios 6–9 PM hora Colombia 🇨🇴 en TikTok 🔴 A veces también transmite en Twitch y Kick. Sígueme en TikTok y activa las notificaciones para no perderte ninguno.",
      links: [{ label: "TikTok en vivo", href: "https://www.tiktok.com/@exboard_" }, { label: "Twitch", href: "https://www.twitch.tv/exboard" }, { label: "Kick", href: "https://kick.com/exboard" }]
    },
    {
      keywords: ["descarga", "descargas", "pollrate", "polling", "hz", "control", "mando", "app", "programa", "opti"],
      answer: "En Descargas tienes Opti PollRate, la herramienta gratuita de ExBoarD para medir en tiempo real a cuántos Hz responde tu control (125, 250, 500 o 1000 Hz) y detectar latencia antes de jugar competitivo.",
      links: [{ label: "Ir a descargas", href: "#descargas" }]
    },
    {
      keywords: ["tienda", "comprar", "precio", "precios", "producto", "productos", "cuanto cuesta", "cuánto cuesta", "venden"],
      answer: "En la Tienda ExBoarD encuentras sus productos y servicios con precio. El pedido se hace por Discord: entra y abre tu ticket en la sección de tickets 🎫",
      links: [{ label: "Ir a la tienda", href: "#tienda" }, { label: "Abrir Discord", href: "https://discord.gg/UF9n665pkH" }]
    },
    {
      keywords: ["optimizacion", "optimización", "optimizar", "pc", "fps", "lag", "bios", "windows", "tuning", "rendimiento", "latencia", "ticket", "tickets"],
      answer: "ExBoarD ofrece optimización pro de PC gaming: Windows + tuning seguro de BIOS (XMP/EXPO, ReBAR), GPU y polling rate de control/mouse. El servicio está en la tienda con su precio y se pide abriendo un ticket en Discord 🎫",
      links: [{ label: "Ver optimización en la tienda", href: "#tienda" }, { label: "Abrir Discord", href: "https://discord.gg/UF9n665pkH" }]
    },
    {
      keywords: ["meta", "clase", "clases", "loadout", "arma", "armas", "warzone", "mw4", "corta", "larga", "codigo", "código"],
      answer: "Las clases meta actuales están en sus videos: revisa los últimos videos de la página, ahí deja las clases con sus códigos para copiarlas directo 🔫",
      links: [{ label: "Ver videos", href: "#noticias" }, { label: "YouTube", href: "https://www.youtube.com/@ExBoarD" }]
    },
    {
      keywords: ["video", "videos", "ultimo", "último", "nuevo", "noticias", "publica"],
      answer: "Publica videos a diario, normalmente a las 12:30 PM y 7:00 PM (hora de Chicago). Los más recientes están en la sección de videos de esta página.",
      links: [{ label: "Últimos videos", href: "#noticias" }]
    },
    {
      keywords: ["contacto", "contactar", "mensaje", "escribir", "hablar", "correo", "email", "whatsapp", "colaboracion", "colaboraciones", "patrocinio", "marca", "prensa", "negocio"],
      answer: "Para optimizaciones y atención, abre tu ticket en Discord 🎫 Correo general: contacto@exboardgaming.com. Colaboraciones y marcas: colaboraciones@exboardgaming.com.",
      links: [{ label: "Abrir Discord", href: "https://discord.gg/UF9n665pkH" }, { label: "contacto@exboardgaming.com", href: "mailto:contacto@exboardgaming.com" }, { label: "colaboraciones@exboardgaming.com", href: "mailto:colaboraciones@exboardgaming.com" }]
    },
    {
      keywords: ["herramientas", "probador", "probar mando", "drift", "polling", "hz", "calibrar", "joystick"],
      answer: "En la sección Herramientas puedes probar tu mando en vivo, medir su polling rate y detectar drift, gratis desde Chrome o Edge en PC 🎮",
      links: [{ label: "Abrir Herramientas", href: "/herramientas/" }]
    },
    {
      keywords: ["hola", "buenas", "hey", "que tal", "qué tal", "saludos"],
      answer: "¡Hola! 👋 Soy EX. ¿Buscas los directos, las descargas, la tienda o info de optimización de PC?",
      links: []
    },
    {
      keywords: ["gracias", "genial", "perfecto", "excelente"],
      answer: "¡De nada! 🔥 Nos vemos en el directo de TikTok.",
      links: [{ label: "TikTok @exboard_", href: "https://www.tiktok.com/@exboard_" }]
    }
  ]
};

# Notificaciones internas

## Preparación

Se requiere MySQL 8 con InnoDB. Sobre la base existente, ejecutar `npm run migrate` antes de iniciar la versión nueva. La migración crea el outbox, las bandejas y la configuración, y asigna códigos de consulta a mensualidades existentes. Los nuevos códigos se generan mediante el valor predeterminado de MySQL. Configurar `CLIENT_URL` con la URL pública de la aplicación para generar los QR.

## Procesamiento

La renovación confirmada registra un evento en la misma transacción. El procesador se ejecuta al iniciar el servidor y cada 60 segundos. Materializa una notificación por administrador destinatario y marca el evento como procesado en una transacción. La clave del evento y la combinación de evento y usuario evitan duplicados. Ante un fallo, el evento permanece pendiente y se programa un reintento con espera creciente. Varias instancias pueden procesar eventos mediante `SKIP LOCKED`.

Los recordatorios se programan por mensualidad y fecha de vencimiento. La anticipación inicial es de 2 días calendario y se configura por parqueadero. Se utiliza `America/Bogota`, la zona de referencia del proyecto. Tras una interrupción se recuperan recordatorios hasta el día del vencimiento. La consulta QR muestra el aviso del ciclo vigente cuando el evento está procesado. Una renovación o cancelación deja de mostrar el aviso anterior. La configuración y el procesamiento de WhatsApp permanecen independientes.

## Consultas

- `GET /api/v1/notificaciones?pagina=1&limite=20` devuelve la bandeja y el contador de no leídas del usuario actual.
- `PATCH /api/v1/notificaciones/:id/leer` marca una notificación como leída.
- `GET` y `PUT /api/v1/notificaciones/configuracion` consultan o actualizan `diasAnticipacion` para el parqueadero del administrador. El rango admitido es de 0 a 30.
- `GET /api/v1/notificaciones/qr/:codigo` devuelve una imagen PNG en formato data URL para el administrador del parqueadero.
- `GET /api/v1/clientes-mensuales/qr/:codigo` devuelve la consulta pública y `avisoVencimiento` cuando corresponde. La página de la aplicación utiliza `/m/:codigoQr`.

Para comprobar el flujo manualmente, renovar una suscripción SaaS y una mensualidad, abrir las bandejas de los roles correspondientes y marcar avisos como leídos. Ajustar la anticipación de un parqueadero y consultar el QR de una mensualidad próxima a vencer después de un ciclo del procesador.

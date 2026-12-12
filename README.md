# RETO24

Base modular en Next.js, TypeScript, Prisma 7 y MySQL. El acceso de adultos está en / y el resumen de familias en /familia. El diseño es provisional.

## Desarrollo local

1. Instala dependencias con npm ci.
2. Usa una base MySQL llamada reto24 y un usuario local con permisos sobre esa base. Copia .env.example a .env y completa DATABASE_URL con los caracteres especiales de la contraseña codificados para URL.
3. Ejecuta npm run db:deploy para aplicar las migraciones y npm run check para generar el cliente y verificar tipos.
4. Ejecuta npm run dev y abre http://localhost:3000. El acceso se desactiva si falta DATABASE_URL.
5. Ejecuta npm test y npm run build para comprobar las reglas y compilar. En producción las cookies requieren HTTPS.

## Estado y siguiente bloque

La migración 001_base se aplicó en MySQL local. Se probaron las acciones de servidor con dos familias temporales y cookies y redirecciones simuladas. Pasaron el registro, inicio de sesión, revocación de sesión, aislamiento entre familias y dos aprobaciones concurrentes con un único crédito. Falta probar en navegador. La operación approve aún no tiene interfaz.

## Administración

Registra una cuenta propia y comprueba su identidad antes de asignar permisos. En la terminal local ejecuta `npm run admin -- correo@ejemplo.com` con su correo. El registro público nunca concede permisos administrativos. Abre /admin desde /familia.

La migración 002_subscription_log registra cada activación. Los importes son totales por periodo en MXN. Vacío deshabilita la tarifa y cero la habilita gratis. Una activación manual comienza de inmediato y solo puede reemplazar una suscripción vencida. Las condiciones quedan guardadas. Los módulos son configuración para las próximas funciones, aún sin pasarela de pagos.

Se probaron en MySQL los permisos administrativos, el bloqueo de tarifas desactivadas y suscripciones vigentes, el historial y la conservación del precio. También se comprobaron por HTTP el acceso a /admin y el aislamiento de /familia con sesiones temporales.

Siguiente bloque: perfiles infantiles, límites por plan y misiones. Antes de publicar incorporar límites de intentos, verificación de correo y recuperación de cuenta.

## Compra en línea

Aplica la migración 004_checkout mediante `npm run db:deploy`. La compra con
Checkout Pro (Orders API) requiere `RETO24_PUBLIC_URL` con el origen HTTPS del
sitio, `MP_ACCESS_TOKEN` y `MP_WEBHOOK_SECRET` de la misma aplicación y entorno.
En Mercado Pago configura el evento **Orders** para
`<RETO24_PUBLIC_URL>/api/mercadopago` y prueba un checkout completo antes de
habilitar credenciales reales. Usa una base separada para la prueba del flujo de pago.

El regreso del checkout solo muestra el estado. El webhook firma el evento y
RETO24 consulta la orden y verifica estado, moneda y monto antes de activar.
Una orden sin pago terminal permite iniciar otra compra. Los cambios de precio
no alteran una orden ya creada. Los planes con importe cero se activan sin checkout.
Las solicitudes del flujo anterior se conservan como datos históricos.

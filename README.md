# CheckFuel

Aplicación de consulta de gasolineras con cuentas propias y favoritos por usuario.

## Arquitectura

Docker Compose levanta dos servicios:

- `checkfuel`: Spring MVC con la API, Spring Security y el frontend React compilado dentro del mismo JAR, en el puerto 8080.
- `mariadb`: usuarios, hashes de contraseñas y favoritos, con volumen persistente. El puerto 3306 solo se publica en localhost.

Las cuentas se gestionan en Spring; no requieren otro contenedor ni un proveedor de identidad externo.
Las estaciones se consultan en la API de carburantes. La tabla `stations` conserva los identificadores necesarios para los favoritos; sus datos actuales se consultan en la API.

La propiedad `fuel.api.base-url` de `application.properties` define la dirección base de la fuente externa. El backend añade `/EstacionesTerrestres/` para obtener los datos; abrir solamente la dirección base no equivale a consultar ese endpoint.

```text
https://energia.serviciosmin.gob.es/ServiciosRestCarburantes/PreciosCarburantes/EstacionesTerrestres/
```

La consulta al servicio externo la realiza Spring, no el navegador ni el proxy de Vite. Si se cambia la configuración, hay que recompilar o reconstruir la imagen y reiniciar la aplicación para que use el nuevo valor.

## Arranque con Docker

1. Copia `.env.example` a `.env` y configura las contraseñas antes del primer arranque.
2. Ejecuta `docker compose up --build -d`.
3. Abre http://localhost:8080.

MariaDB debe superar su comprobación de salud antes de arrancar la aplicación. Spring ejecuta `schema.sql` al arrancar en Docker.
El esquema añade `password_hash` también a tablas de usuarios existentes y conserva sus datos. Los usuarios anteriores sin hash no pueden iniciar sesión; no se les asigna una contraseña automática.
El nombre de la base de datos es `checkfuel`. Si un volumen antiguo se inicializó con otro nombre, es necesario crear `checkfuel` y migrar sus datos antes del arranque; las variables de MariaDB solo inicializan volúmenes nuevos. No elimines el volumen para resolverlo si contiene datos que quieras conservar.
Cambiar las contraseñas de `.env` tampoco modifica las credenciales de un volumen existente: deben actualizarse en MariaDB.

## Cuentas y seguridad

El registro solicita nombre, correo y contraseña de entre 12 y 72 caracteres (máximo 72 bytes UTF-8).
El correo se normaliza a minúsculas y es único. Las contraseñas se guardan con BCrypt; las respuestas de la API nunca incluyen el hash.

La sesión usa una cookie HttpOnly y SameSite=Lax, caduca tras 30 minutos de inactividad y cambia de identificador al iniciar sesión.
Las sesiones viven en la memoria del contenedor: un reinicio cierra las sesiones, pero conserva cuentas y favoritos en MariaDB.
Para servir la aplicación por HTTPS configura `SESSION_COOKIE_SECURE=true`. En producción configura contraseñas propias y HTTPS en el punto de entrada.
El acceso de lectura a estaciones sigue siendo público. Los favoritos siempre se obtienen del usuario autenticado, sin aceptar un identificador de usuario enviado por el navegador.

## Reportes y administración

Las cuentas nuevas y existentes tienen el rol `USER`. Un usuario con sesión puede enviar un reporte general o desde el detalle de una estación. Los administradores pueden consultar los reportes y cambiar su estado entre pendiente, en revisión y resuelto. La API comprueba el rol de administrador y todas las modificaciones requieren CSRF.

Para asignar el primer administrador, registra primero una cuenta y, con acceso autorizado a MariaDB, ejecuta `UPDATE app_users SET role = 'ADMIN' WHERE email = 'correo@ejemplo.com';` sustituyendo el correo por el de esa cuenta. Cierra sus sesiones e inicia sesión de nuevo para que se actualicen los permisos. Para retirar el rol, utiliza `USER` y cierra igualmente sus sesiones; el cambio de rol en la base de datos no revoca por sí solo sesiones activas.

Al eliminar una cuenta se conserva el reporte y su autor pasa a ser nulo. Si se elimina una estación de la tabla local, su referencia en los reportes pasa a ser nula. La aplicación no elimina automáticamente estaciones locales cuando desaparecen de la API externa, para evitar borrar referencias por una respuesta temporalmente incompleta.

| Método | Endpoint | Función |
| --- | --- | --- |
| GET | `/api/v1/auth/csrf` | Obtener token y nombre de cabecera CSRF |
| POST | `/api/v1/auth/register` | Registrar con JSON: `email`, `password`, `displayName` |
| POST | `/api/v1/auth/login` | Iniciar sesión con formulario: `email`, `password` |
| GET | `/api/v1/auth/me` | Consultar la cuenta autenticada |
| POST | `/api/v1/auth/logout` | Invalidar la sesión |
| GET | `/api/v1/favorites` | Listar identificadores de estaciones favoritas |
| PUT | `/api/v1/favorites/{stationId}` | Añadir una estación a favoritos |
| DELETE | `/api/v1/favorites/{stationId}` | Quitar una estación de favoritos |

Todas las operaciones que modifican datos necesitan el token CSRF y la cookie de sesión. El frontend obtiene un token antes de cada operación, también tras iniciar o cerrar sesión.
El registro no inicia sesión automáticamente en la API; la interfaz realiza el inicio de sesión tras completar el registro.

La verificación del correo y la recuperación de contraseñas por email todavía no están implementadas. No se envían correos ni se acredita que el usuario controle la dirección registrada.

## Histórico y coste de repostaje

La aplicación recopila precios al arrancar y después aproximadamente cada hora. Conserva la última muestra disponible de cada día UTC para las estaciones con precio de gasolina 95 o gasóleo A, durante el día actual y los 29 días UTC anteriores. El detalle muestra la evolución y una tabla con los datos disponibles. Los días sin recopilación quedan vacíos; no se inventan datos anteriores a la instalación. Los datos caducados se eliminan durante la siguiente recopilación, y las consultas nunca devuelven días fuera de ese intervalo. Si la recopilación falla se vuelve a intentar en la siguiente ejecución.

Las estaciones se guardan en memoria. Tras 30 minutos, la siguiente consulta inicia una actualización en segundo plano y sigue usando la última respuesta válida; si falla, se reintenta tras 60 segundos. Se advierte cuando los datos superan una hora y dejan de servirse tras 24 horas. Los valores se pueden configurar con `fuel.cache.refresh-minutes`, `fuel.cache.retry-seconds`, `fuel.cache.warning-minutes` y `fuel.cache.max-age-hours`. La fecha mostrada es el momento de descarga por CheckFuel, no la fecha en que la estación cambió su precio. La caché se pierde al reiniciar. El histórico usa la fecha de la descarga real y no vuelve a registrar la misma muestra como si fuera nueva.

En el listado se pueden introducir hasta 1000 litros y elegir combustible para comparar el coste estimado de cada estación con el precio más bajo de los resultados filtrados, incluidas todas sus páginas. El cálculo multiplica litros por precio por litro y no incluye distancia, descuentos ni cambios de precio posteriores.

## Desarrollo y comprobaciones

### Interfaz React

La interfaz de desarrollo se abre en la URL que muestra `npm run dev` (normalmente http://localhost:5173). Al ejecutar Spring directamente desde IntelliJ, el puerto 8080 sirve el HTML anterior; Docker incorpora la interfaz React compilada.

Durante el desarrollo, Vite y Spring son servidores separados: Vite usa normalmente el puerto 5173 y Spring el 8080. El navegador solicita rutas relativas como `/api/v1/stations` al servidor Vite; el proxy configurado en `frontend_checkfuel/vite.config.ts` las reenvía a `http://127.0.0.1:8080`. Como el navegador se comunica con el mismo origen desde el que cargó la interfaz, no es necesario habilitar CORS para estas peticiones y la cookie de sesión se usa en ese mismo origen. Ambos servidores deben estar arrancados; si Spring no escucha en el puerto 8080, Vite devolverá un `502`.

En Docker, Spring sirve tanto el frontend compilado como la API desde el puerto 8080; el servidor de desarrollo y el proxy de Vite no intervienen. En un despliegue con HTTPS, un proxy inverso puede servir el frontend y dirigir `/api` al backend bajo el mismo origen. Si el navegador accede directamente a una API en otro origen, habrá que configurar CORS para el origen permitido y, cuando se utilicen cookies, permitir credenciales y configurar la cookie apropiadamente. En cualquier caso, HTTPS y las opciones de seguridad de la cookie siguen siendo necesarios en producción.

Los controles de cuenta aparecen a la derecha. En el listado, **Restablecer filtros** limpia búsqueda, marca, municipio y ordenación, vuelve a la primera página y restaura las estaciones cercanas cuando hay ubicación disponible. **Mostrar todas las estaciones** cambia el alcance manteniendo los demás filtros y la paginación.

Los ajustes están en `/account.html?view=settings`. El tema claro u oscuro se conserva en este navegador; inicialmente sigue el tema del sistema. Los datos de cuenta permiten cambiar nombre, correo y contraseña verificando la contraseña actual. Guardar cambios cierra todas las sesiones de esa cuenta. La eliminación requiere contraseña y confirmación y borra también los favoritos mediante la relación de la base de datos.

| Método | Endpoint | Función |
| --- | --- | --- |
| PUT | `/api/v1/auth/me` | Actualizar `email`, `displayName`, `currentPassword` y `newPassword` opcional; devuelve 204 y cierra las sesiones |
| DELETE | `/api/v1/auth/me` | Eliminar la cuenta autenticada con `currentPassword`; devuelve 204 y cierra las sesiones |

Ambas operaciones requieren sesión y token CSRF.

El backend requiere JDK 21. Arranca MariaDB con `docker compose up -d mariadb` y configura `SPRING_SQL_INIT_MODE=always` al ejecutar `./mvnw spring-boot:run` para crear o actualizar el esquema.
En Windows utiliza `mvnw.cmd`. El frontend se inicia desde `frontend_checkfuel` con `npm ci` y `npm run dev`; Vite redirige `/api` al backend en el puerto 8080.

Si Spring muestra `Connection refused` para `localhost:3306`, comprueba que Docker Desktop esté iniciado y ejecuta `docker compose up -d mariadb`; `docker compose ps` permite revisar su estado. Espera a que MariaDB esté `healthy` antes de iniciar Spring. No elimines el volumen de MariaDB para solucionar un problema de conexión.

- Backend: `./mvnw test`.
- Las pruebas de MariaDB se omiten por defecto. Para ejecutarlas, configura `SPRING_R2DBC_URL`, `SPRING_R2DBC_USERNAME` y `SPRING_R2DBC_PASSWORD` para una base de datos de pruebas aislada, y activa `CHECKFUEL_SECURITY_TEST_DB=true` o `CHECKFUEL_HISTORY_TEST_DB=true`. Las pruebas crean tablas y datos y pueden eliminar datos antiguos del histórico; no las ejecutes contra una base de datos compartida o de producción.
- Frontend: `npm run build` y `npm run lint` desde `frontend_checkfuel`.
- Configuración Docker: `docker compose config --quiet`.

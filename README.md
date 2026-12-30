# Mi biblioteca

```text
MI BIBLIOTECA (versión Google Drive)

La app solo se conecta con tu cuenta de Google. No borra archivos.
Un archivo solo sale si tú pulsas WhatsApp o Enviar correo.
Esta carpeta contiene el programa, nunca tus archivos.

0) SIN CUENTA
   Toca "Elegir archivos de mi dispositivo". Las copias se guardan solo en ese navegador.
   Los pasos 2 a 4 son para guardarlos en Google Drive y verlos en el PC y en el movil.

1) PUBLICAR
   Sube todos estos ficheros a un repositorio público de GitHub llamado "biblioteca".
   En el repositorio: Settings (Ajustes) > Pages > Branch (rama): main > Save (Guardar).
   Dirección final: https://ndrojasm-oss.github.io/biblioteca/

2) PERMISO DE GOOGLE (una sola vez, en https://console.cloud.google.com)
   a. Crea un proyecto llamado "Mi biblioteca".
   b. En "APIs y servicios > Biblioteca" habilita "Google Drive API" y "Gmail API".
   c. En la pantalla de consentimiento (Google Auth Platform) elige público "Externo", pon tu correo
      y añade ese mismo correo en "Usuarios de prueba".
   d. En "Clientes" crea uno de tipo "Aplicación web".
      URI de redireccionamiento autorizado (exacto, con la barra final):
      https://ndrojasm-oss.github.io/biblioteca/
   e. Copia el "ID de cliente" (termina en .apps.googleusercontent.com). NO copies el secreto.

3) ENTRAR
   Abre la dirección, pega el ID si te lo pide y toca "Entrar con Google".
   Google avisará de que la app no está verificada: es tu propia app.
   Marca las casillas de Drive y Gmail (solo enviar) y elige tu carpeta.

4) CARPETA DEL PC
   Instala "Google Drive para ordenadores" y pon tu carpeta dentro de "Mi unidad".
   Lo que muevas o renombres en la app cambia en el PC, y al revés.
```

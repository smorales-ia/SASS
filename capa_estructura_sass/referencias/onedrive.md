# OneDrive por Microsoft Graph (RF-77)

> Leído el 21-dic-2026 en learn.microsoft.com ([ingreso](https://learn.microsoft.com/en-us/graph/auth-v2-user),
> [listar](https://learn.microsoft.com/en-us/graph/api/driveitem-list-children?view=graph-rest-1.0),
> [crear carpeta](https://learn.microsoft.com/en-us/graph/api/driveitem-post-children?view=graph-rest-1.0),
> [descargar](https://learn.microsoft.com/en-us/graph/api/driveitem-get-content?view=graph-rest-1.0),
> [vigencia](https://learn.microsoft.com/en-us/entra/identity-platform/refresh-tokens)). La nube no llega ahí.

- **Ingreso:** `https://login.microsoftonline.com/common/oauth2/v2.0/authorize` y `POST …/common/oauth2/v2.0/token`.
  `common` sirve para cuentas personales y de empresa. Es una aplicación web: lleva `client_secret`.
- **Permisos:** `offline_access` (sin él no hay token de renovación) y `Files.ReadWrite`.
- **Renovar:** `grant_type=refresh_token`. Cada uso entrega un token nuevo que reemplaza al anterior: se guarda en el
  mismo paso. Duran 90 días en cuentas de empresa con aplicación web; se revocan al cambiar la contraseña o cerrar
  sesiones. Para cuentas personales la página no lo dice.
- **Listar:** `GET https://graph.microsoft.com/v1.0/me/drive/root/children` o
  `GET /drives/{drive-id}/items/{item-id}/children`; 200 por página, sigue en `@odata.nextLink`.
- **Crear carpeta:** `POST /me/drive/root/children` con
  `{ "name": "…", "folder": {}, "@microsoft.graph.conflictBehavior": "rename" }` → 201.
- **Descargar:** `GET /me/drive/items/{item-id}/content` → 302 a una dirección temporal que se pide **sin**
  `Authorization` y vence en minutos.

## Por confirmar con la cuenta real
| Dato | Supuesto para construir |
|---|---|
| Subir un archivo | `PUT /me/drive/items/{carpeta-id}:/{nombre}:/content`; sobre el tope, sesión de subida (`createUploadSession`) |
| Otros valores de `conflictBehavior` | `fail` y `replace`; la app nunca usa `replace` sobre algo que no creó |
| PKCE en este flujo | se envía `code_challenge` S256 |
| Vigencia del token en cuentas personales | si la renovación falla, se avisa y se guarda en la carpeta interna |

**Google Drive:** su documentación no se pudo leer ese día. Se construye contra la misma batería de contrato y todos sus
campos quedan por confirmar.

<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ pnpm install
```

## Compile and run the project

```bash
# development
$ pnpm run start

# watch mode
$ pnpm run start:dev

# production mode
$ pnpm run start:prod
```

## Run tests

```bash
# unit tests
$ pnpm run test

# e2e tests
$ pnpm run test:e2e

# test coverage
$ pnpm run test:cov
```

## Migración y seed de seguridad

Con las tablas del esquema `seguridad` creadas, ejecuta las migraciones
pendientes desde la raíz del backend:

```bash
pnpm migration:run
```

La migración `SeedSecurityData` crea o actualiza los usuarios
`alvaro.choque`, `missael.apaza` y `ronald.quispe`, el rol `ADMINISTRADOR`,
los cinco módulos, los permisos y las asignaciones de rol a módulo y permiso.
También asigna `ADMINISTRADOR` a los tres usuarios. No crea sesiones de ejemplo:
la tabla de sesiones debe llenarse con accesos reales. La migración no configura
contraseñas; la autenticación se realiza mediante LDAP.

La migración `RepairSecurityUsers` repone esos usuarios si la migración inicial
ya figura como aplicada pero no hay usuarios activos en la tabla. Luego
`pnpm migration:run` continuará con las migraciones pendientes, incluido el seed
de Aranceles.

`SeedArancelGeneral` se ejecuta después de los seeds de bancos, dependencias y
cuentas que necesita; `SeedArancelDetalle` se ejecuta después de los aranceles
generales y tipos VUT. El seed de detalles valida esas referencias antes de
insertar.

Si `migration:show` indica que no hay pendientes, pero las tablas de seed están
vacías, `RepairEmptySeedData` vuelve a ejecutar los seeds en orden. Solo se
ejecuta si todas las tablas cubiertas están vacías; si encuentra datos, falla
sin modificarlos.

La migración `SeedCatalogosAranceles` agrega los módulos `CATALOGOS` y
`ARANCELES`, sus permisos de consulta y gestión, y los asigna al rol
`ADMINISTRADOR`. Es idempotente y requiere que la primera migración de seguridad
ya haya creado un usuario activo y dicho rol. Ejecuta `pnpm migration:run` para
aplicar todas las migraciones pendientes en orden.

La migración `SeedCatalogoDemoData` agrega un registro de demostración por tabla
para UFV, requisitos, personas naturales y jurídicas, interés, dependencias,
cuentas bancarias, calendario y bancos. También crea un tipo de trámite demo
para poder relacionar el requisito en `arancel.requisito`. Estos datos son
ficticios y no representan valores oficiales de UFV, interés, identidad ni
cuentas bancarias. Los conflictos con datos existentes no los modifican.

Para consultar qué migraciones se ejecutaron:

```bash
pnpm migration:show
```

La migración usa la conexión configurada en `.env` (`DB_HOST`, `DB_PORT`,
`DB_USERNAME`, `DB_PASSWORD` y `DB_NAME`). El comando no crea las tablas del
esquema; estas deben existir antes de ejecutar el seed. No tiene rollback
automático para evitar borrar usuarios o permisos que ya estén en uso.

## Datos de autorización en el login

`POST /api/auth/login` conserva `user.roles` como lista de códigos y ahora
incluye también `user.permisos`, `user.modulos` y `user.roles_detalle`. Estos
datos se calculan con las asignaciones activas de `usuario_rol` y
`rol_modulo_permiso`; el JWT contiene los códigos de roles y permisos efectivos.
Un usuario sin registro o rol activo no recibe roles por defecto.
Las escrituras del esquema de seguridad toman el UUID del usuario autenticado
desde ese JWT; después de desplegar este cambio, inicia sesión nuevamente para
obtener un token con `user_id`.

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ pnpm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).

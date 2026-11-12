import 'reflect-metadata';
import { Ufv } from 'src/modules/catalogo/ufv/entities/ufv.entity';
import { DataSource } from 'typeorm';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,

  entities: [Ufv],

  migrations: ['src/database/migrations/*.ts'],

  synchronize: false,
});

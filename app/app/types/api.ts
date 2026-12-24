import { z } from 'zod'

export const headerPairSchema = z.tuple([z.string(), z.string()])

export const roomViewSchema = z.strictObject({
  id: z.string(),
  isPrivate: z.boolean(),
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime()
})

export const createdRoomSchema = z.strictObject({
  room: roomViewSchema,
  accessToken: z.string().nullable()
})

export const roomAccessSchema = z.strictObject({ accessToken: z.string() })

export const roomResponseSchema = z.strictObject({
  status: z.int(),
  headers: z.array(headerPairSchema),
  body: z.string()
})

export const bodyViewSchema = z.strictObject({
  encoding: z.enum(['utf8', 'base64']),
  content: z.string(),
  sizeBytes: z.int(),
  partial: z.boolean(),
  truncated: z.boolean()
})

export const requestSummarySchema = z.strictObject({
  id: z.int(),
  method: z.string(),
  url: z.string(),
  receivedAt: z.iso.datetime(),
  sizeBytes: z.int(),
  responseStatus: z.int()
})

export const requestDetailSchema = z.strictObject({
  ...requestSummarySchema.shape,
  ip: z.string(),
  headers: z.array(headerPairSchema),
  body: bodyViewSchema,
  response: roomResponseSchema
})

export const envelopeSchema = <T extends z.ZodType>(data: T) =>
  z.strictObject({ status: z.int(), message: z.string(), data })

export const errorDataSchema = z
  .strictObject({
    errors: z.array(z.strictObject({ path: z.string(), message: z.string() }))
  })
  .nullable()

export type HeaderPair = z.infer<typeof headerPairSchema>
export type RoomView = z.infer<typeof roomViewSchema>
export type CreatedRoom = z.infer<typeof createdRoomSchema>
export type RoomAccess = z.infer<typeof roomAccessSchema>
export type RoomResponse = z.infer<typeof roomResponseSchema>
export type BodyView = z.infer<typeof bodyViewSchema>
export type RequestSummary = z.infer<typeof requestSummarySchema>
export type RequestDetail = z.infer<typeof requestDetailSchema>
export type ErrorData = z.infer<typeof errorDataSchema>
export interface Envelope<T> { status: number, message: string, data: T }

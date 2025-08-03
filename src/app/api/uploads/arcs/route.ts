import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'

// Helper function to save file
async function saveFile(formData: FormData): Promise<string> {
  const file = formData.get('file') as File
  if (!file) {
    throw new Error('No file provided')
  }

  const bytes = await file.arrayBuffer()
  const buffer = Buffer.from(bytes)

  // Create uploads directory if it doesn't exist
  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'arcs')
  if (!existsSync(uploadDir)) {
    await mkdir(uploadDir, { recursive: true })
  }

  // Generate a unique filename with timestamp and random string
  const timestamp = Date.now()
  const randomString = Math.random().toString(36).substring(2, 10)
  const fileExtension = path.extname(file.name)
  const uniqueFilename = `${timestamp}-${randomString}${fileExtension}`
  const filePath = path.join(uploadDir, uniqueFilename)
  
  await writeFile(filePath, buffer)
  return `/uploads/arcs/${uniqueFilename}`
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const url = await saveFile(formData)
    
    return NextResponse.json({ url })
  } catch (error) {
    console.error('Error uploading file:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to upload file' },
      { status: 500 }
    )
  }
}
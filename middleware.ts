import { getToken } from "next-auth/jwt"
import { NextRequest, NextResponse } from "next/server"

const routePermissions: Record<string, string[]> = {
    '/admin/events': ['events.read', 'events.create', 'events.update', 'events.delete'],
    '/admin/notifications': ['notifications.read', 'notifications.create', 'notifications.update', 'notifications.delete'],
    '/admin/certificates': ['certificates.read', 'certificates.create', 'certificates.update', 'certificates.delete'],
    '/admin/registration': ['registrations.read', 'registrations.create', 'registrations.update', 'registrations.delete'],
    '/admin/competitions': ['competitions.read', 'competitions.create', 'competitions.update', 'competitions.delete'],
    '/admin/users': ['users.read', 'users.create', 'users.update', 'users.delete'],
    '/admin/roles': ['roles.read', 'roles.create', 'roles.update', 'roles.delete'],
}

export default async function middleware(req: NextRequest) {
    const { pathname, search } = req.nextUrl

    // Derive cookie security from the actual request protocol so custom domains
    // work even if NEXTAUTH_URL is unset or differs from the active host.
    const forwardedProto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim()
    const isHttps = req.nextUrl.protocol === 'https:' || forwardedProto === 'https'

    const token = await getToken({
        req,
        secret: process.env.NEXTAUTH_SECRET,
        secureCookie: isHttps,
    })

    if (!token) {
        const signInUrl = req.nextUrl.clone()
        signInUrl.pathname = '/login'
        signInUrl.search = ''
        signInUrl.searchParams.set('callbackUrl', `${pathname}${search}`)
        return NextResponse.redirect(signInUrl)
    }

    if (pathname === '/admin') {
        return NextResponse.next()
    }

    const permissions = (token?.permissions as string[]) || []
    const requiredPermissions = routePermissions[pathname]

    if (requiredPermissions) {
        const hasPermission = requiredPermissions.some(permission =>
            permissions.includes(permission)
        )

        if (!hasPermission) {
            const url = req.nextUrl.clone()
            url.pathname = '/admin'
            url.search = ''
            url.searchParams.set('error', 'insufficient_permissions')
            return NextResponse.redirect(url)
        }
    }

    return NextResponse.next()
}

export const config = {
    matcher: ['/admin/:path*']
}

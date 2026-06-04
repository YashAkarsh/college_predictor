# Alpha-Auth Developer Documentation

Welcome to the Alpha-Auth Identity Provider (IdP) documentation. Alpha-Auth is a centralized OAuth2/OIDC compliant authentication service designed for the AlphaJEE startup ecosystem.

## Overview

Alpha-Auth provides a unified identity layer for all AlphaJEE applications (tenants). It handles user registration, login (email and Google), secure session management, and granular student profiling during onboarding.

### Core Philosophy

- **Single Source of Truth**: One user identity (`alpha_id`) across all products.
- **Data Isolation**: Authentication is centralized; product-specific data remains in the tenant's database.
- **Edge Native**: Built on Cloudflare Workers for global low-latency.

## Getting Started for Developers

To integrate your application with Alpha-Auth, you will need to follow the standard OAuth2 Authorization Code flow.

### Prerequisites

1. **Client ID**: A unique identifier for your application (e.g., `prod_anhydro_123`).
2. **Client Secret**: A secure key used for server-to-server communication.
3. **Redirect URI**: A whitelist of URLs in your application where Alpha-Auth can send users after authentication.

### Key Base URLs

- **Production**: `https://auth.alphajee.com`
- **API Version**: `v1`
- **Base API Path**: `https://auth.alphajee.com/api/v1`

---

## Documentation Index

1. [**OAuth2 Flow Guide**](./OAUTH2_FLOW.md): Step-by-step guide to the login handshake.
2. [**API Reference**](./API_REFERENCE.md): Detailed documentation of all public endpoints.
3. [**Integration Examples**](./EXAMPLES.md): Code snippets for Node.js/React integrations.

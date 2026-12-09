--
-- PostgreSQL database dump
--

\restrict HIKx4bkWIPaRnZN6p90i5F7mb5VTXfYWmFNxcayTmPtWzlaGv17iJXuFloyjX2N

-- Dumped from database version 19.0 (Debian 19.0-2.pgdg13+1)
-- Dumped by pg_dump version 19.0 (Debian 19.0-2.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: audit; Type: TABLE; Schema: public; Owner: tickets
--

CREATE TABLE public.audit (
    id bigint NOT NULL,
    legacy_id bigint,
    at text NOT NULL,
    actor text NOT NULL,
    action text NOT NULL,
    target text
);


ALTER TABLE public.audit OWNER TO tickets;

--
-- Name: audit_id_seq; Type: SEQUENCE; Schema: public; Owner: tickets
--

ALTER TABLE public.audit ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.audit_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: flyway_schema_history; Type: TABLE; Schema: public; Owner: tickets
--

CREATE TABLE public.flyway_schema_history (
    installed_rank integer NOT NULL,
    version character varying(50),
    description character varying(200) NOT NULL,
    type character varying(20) NOT NULL,
    script character varying(1000) NOT NULL,
    checksum integer,
    installed_by character varying(100) NOT NULL,
    installed_on timestamp without time zone DEFAULT now() NOT NULL,
    execution_time integer NOT NULL,
    success boolean NOT NULL
);


ALTER TABLE public.flyway_schema_history OWNER TO tickets;

--
-- Name: legacy_imports; Type: TABLE; Schema: public; Owner: tickets
--

CREATE TABLE public.legacy_imports (
    source_sha256 text NOT NULL,
    imported_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    owners integer NOT NULL,
    tickets integer NOT NULL,
    audit_entries integer NOT NULL
);


ALTER TABLE public.legacy_imports OWNER TO tickets;

--
-- Name: principals; Type: TABLE; Schema: public; Owner: tickets
--

CREATE TABLE public.principals (
    id text NOT NULL,
    username text NOT NULL,
    issuer text,
    identity_key text,
    CONSTRAINT principals_check CHECK (((issuer IS NULL) = (identity_key IS NULL)))
);


ALTER TABLE public.principals OWNER TO tickets;

--
-- Name: tickets; Type: TABLE; Schema: public; Owner: tickets
--

CREATE TABLE public.tickets (
    id text NOT NULL,
    owner_id text NOT NULL,
    merchant text NOT NULL,
    ticket_date date NOT NULL,
    cents bigint NOT NULL,
    photo text,
    CONSTRAINT tickets_cents_check CHECK (((cents >= 1) AND (cents <= '9999999900'::bigint))),
    CONSTRAINT tickets_merchant_check CHECK (((length(merchant) >= 1) AND (length(merchant) <= 100)))
);


ALTER TABLE public.tickets OWNER TO tickets;

--
-- Data for Name: audit; Type: TABLE DATA; Schema: public; Owner: tickets
--

COPY public.audit (id, legacy_id, at, actor, action, target) FROM stdin;
1	1	2026-12-07T09:14:04.051Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	create-user	3b05ffbd-fb5d-417a-83df-29e65e90f1b8
2	2	2026-12-07T09:14:04.182Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	create-user	e80cc19a-4a8f-4263-92e8-4333bd741b7d
3	3	2026-12-07T09:14:04.693Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	create-user	f5296858-30a8-4343-b291-742c66efc4f3
4	4	2026-12-07T09:14:04.821Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	disable-user	f5296858-30a8-4343-b291-742c66efc4f3
5	5	2026-12-07T09:14:05.209Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	80a34d86-614f-4294-a1a6-8fc319c9e97c
6	6	2026-12-07T09:14:05.209Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	0053cd42-9a0b-4d61-851e-81f640ef148d
7	7	2026-12-07T09:14:05.209Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	d6d5ed04-af51-4e0b-8169-5ba12315a820
8	8	2026-12-07T09:14:05.209Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	0c76ea0f-ba1c-4c54-a4c8-3098409331a8
9	9	2026-12-07T09:14:05.209Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	9939461c-fcf1-45c5-b1ec-6682a9d62977
10	10	2026-12-07T09:14:05.209Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	4e6ac812-0738-48ff-baf7-e5870f13b6c0
11	11	2026-12-07T09:14:05.209Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	6f731fbf-7574-4176-935e-e2e460a78d30
12	12	2026-12-07T09:14:05.209Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	97ee1bf7-3b3b-44e1-839e-38ce85a18df4
13	13	2026-12-07T09:14:05.209Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	49903414-5c57-4410-a37d-164b5e10c7d5
14	14	2026-12-07T09:14:05.209Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	cb402a1a-f9d8-4dcb-9aa8-193892a378d1
15	\N	2026-12-07T09:41:38.290588Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	0053cd42-9a0b-4d61-851e-81f640ef148d
16	\N	2026-12-07T09:41:38.291144Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	0c76ea0f-ba1c-4c54-a4c8-3098409331a8
17	\N	2026-12-07T09:41:38.291385Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	49903414-5c57-4410-a37d-164b5e10c7d5
18	\N	2026-12-07T09:41:38.291607Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	4e6ac812-0738-48ff-baf7-e5870f13b6c0
19	\N	2026-12-07T09:41:38.291883Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	6f731fbf-7574-4176-935e-e2e460a78d30
20	\N	2026-12-07T09:41:38.292158Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	80a34d86-614f-4294-a1a6-8fc319c9e97c
21	\N	2026-12-07T09:41:38.292370Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	97ee1bf7-3b3b-44e1-839e-38ce85a18df4
22	\N	2026-12-07T09:41:38.292589Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	9939461c-fcf1-45c5-b1ec-6682a9d62977
23	\N	2026-12-07T09:41:38.292839Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	cb402a1a-f9d8-4dcb-9aa8-193892a378d1
24	\N	2026-12-07T09:41:38.293071Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	d6d5ed04-af51-4e0b-8169-5ba12315a820
25	\N	2026-12-07T09:41:38.296687Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	0053cd42-9a0b-4d61-851e-81f640ef148d
26	\N	2026-12-07T09:41:38.297040Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	0c76ea0f-ba1c-4c54-a4c8-3098409331a8
27	\N	2026-12-07T09:41:38.297296Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	49903414-5c57-4410-a37d-164b5e10c7d5
28	\N	2026-12-07T09:41:38.297497Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	4e6ac812-0738-48ff-baf7-e5870f13b6c0
29	\N	2026-12-07T09:41:38.297700Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	6f731fbf-7574-4176-935e-e2e460a78d30
30	\N	2026-12-07T09:41:38.297990Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	80a34d86-614f-4294-a1a6-8fc319c9e97c
31	\N	2026-12-07T09:41:38.298218Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	97ee1bf7-3b3b-44e1-839e-38ce85a18df4
32	\N	2026-12-07T09:41:38.298436Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	9939461c-fcf1-45c5-b1ec-6682a9d62977
33	\N	2026-12-07T09:41:38.298643Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	cb402a1a-f9d8-4dcb-9aa8-193892a378d1
34	\N	2026-12-07T09:41:38.298868Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	d6d5ed04-af51-4e0b-8169-5ba12315a820
35	\N	2026-12-07T09:41:38.305180Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	read-ticket	49903414-5c57-4410-a37d-164b5e10c7d5
36	\N	2026-12-07T09:41:38.312483Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	read-ticket	cb402a1a-f9d8-4dcb-9aa8-193892a378d1
37	\N	2026-12-07T09:44:20.096938Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	0053cd42-9a0b-4d61-851e-81f640ef148d
38	\N	2026-12-07T09:44:20.097449Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	0c76ea0f-ba1c-4c54-a4c8-3098409331a8
39	\N	2026-12-07T09:44:20.097689Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	49903414-5c57-4410-a37d-164b5e10c7d5
40	\N	2026-12-07T09:44:20.097922Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	4e6ac812-0738-48ff-baf7-e5870f13b6c0
41	\N	2026-12-07T09:44:20.098172Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	6f731fbf-7574-4176-935e-e2e460a78d30
42	\N	2026-12-07T09:44:20.098441Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	80a34d86-614f-4294-a1a6-8fc319c9e97c
43	\N	2026-12-07T09:44:20.098688Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	97ee1bf7-3b3b-44e1-839e-38ce85a18df4
44	\N	2026-12-07T09:44:20.098902Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	9939461c-fcf1-45c5-b1ec-6682a9d62977
45	\N	2026-12-07T09:44:20.099117Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	cb402a1a-f9d8-4dcb-9aa8-193892a378d1
46	\N	2026-12-07T09:44:20.099329Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	d6d5ed04-af51-4e0b-8169-5ba12315a820
47	\N	2026-12-07T09:44:20.103098Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	0053cd42-9a0b-4d61-851e-81f640ef148d
48	\N	2026-12-07T09:44:20.103374Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	0c76ea0f-ba1c-4c54-a4c8-3098409331a8
49	\N	2026-12-07T09:44:20.103551Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	49903414-5c57-4410-a37d-164b5e10c7d5
50	\N	2026-12-07T09:44:20.103758Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	4e6ac812-0738-48ff-baf7-e5870f13b6c0
51	\N	2026-12-07T09:44:20.103975Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	6f731fbf-7574-4176-935e-e2e460a78d30
52	\N	2026-12-07T09:44:20.104254Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	80a34d86-614f-4294-a1a6-8fc319c9e97c
53	\N	2026-12-07T09:44:20.104453Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	97ee1bf7-3b3b-44e1-839e-38ce85a18df4
54	\N	2026-12-07T09:44:20.104724Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	9939461c-fcf1-45c5-b1ec-6682a9d62977
55	\N	2026-12-07T09:44:20.104897Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	cb402a1a-f9d8-4dcb-9aa8-193892a378d1
56	\N	2026-12-07T09:44:20.105064Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	d6d5ed04-af51-4e0b-8169-5ba12315a820
57	\N	2026-12-07T09:44:20.111297Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	read-ticket	49903414-5c57-4410-a37d-164b5e10c7d5
58	\N	2026-12-07T09:44:20.118831Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	read-ticket	cb402a1a-f9d8-4dcb-9aa8-193892a378d1
59	\N	2026-12-07T09:50:11.133640Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	0053cd42-9a0b-4d61-851e-81f640ef148d
60	\N	2026-12-07T09:50:11.134100Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	0c76ea0f-ba1c-4c54-a4c8-3098409331a8
61	\N	2026-12-07T09:50:11.134349Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	49903414-5c57-4410-a37d-164b5e10c7d5
62	\N	2026-12-07T09:50:11.134560Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	4e6ac812-0738-48ff-baf7-e5870f13b6c0
63	\N	2026-12-07T09:50:11.134768Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	6f731fbf-7574-4176-935e-e2e460a78d30
64	\N	2026-12-07T09:50:11.135009Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	80a34d86-614f-4294-a1a6-8fc319c9e97c
65	\N	2026-12-07T09:50:11.135226Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	97ee1bf7-3b3b-44e1-839e-38ce85a18df4
66	\N	2026-12-07T09:50:11.135422Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	9939461c-fcf1-45c5-b1ec-6682a9d62977
67	\N	2026-12-07T09:50:11.135637Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	cb402a1a-f9d8-4dcb-9aa8-193892a378d1
68	\N	2026-12-07T09:50:11.135845Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	list-ticket	d6d5ed04-af51-4e0b-8169-5ba12315a820
69	\N	2026-12-07T09:50:11.139326Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	0053cd42-9a0b-4d61-851e-81f640ef148d
70	\N	2026-12-07T09:50:11.139626Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	0c76ea0f-ba1c-4c54-a4c8-3098409331a8
71	\N	2026-12-07T09:50:11.139839Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	49903414-5c57-4410-a37d-164b5e10c7d5
72	\N	2026-12-07T09:50:11.140015Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	4e6ac812-0738-48ff-baf7-e5870f13b6c0
73	\N	2026-12-07T09:50:11.140173Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	6f731fbf-7574-4176-935e-e2e460a78d30
74	\N	2026-12-07T09:50:11.140346Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	80a34d86-614f-4294-a1a6-8fc319c9e97c
75	\N	2026-12-07T09:50:11.140531Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	97ee1bf7-3b3b-44e1-839e-38ce85a18df4
76	\N	2026-12-07T09:50:11.140719Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	9939461c-fcf1-45c5-b1ec-6682a9d62977
77	\N	2026-12-07T09:50:11.140895Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	cb402a1a-f9d8-4dcb-9aa8-193892a378d1
78	\N	2026-12-07T09:50:11.141063Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	export-ticket	d6d5ed04-af51-4e0b-8169-5ba12315a820
79	\N	2026-12-07T09:50:11.146929Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	read-ticket	49903414-5c57-4410-a37d-164b5e10c7d5
80	\N	2026-12-07T09:50:11.154896Z	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	read-ticket	cb402a1a-f9d8-4dcb-9aa8-193892a378d1
\.


--
-- Data for Name: flyway_schema_history; Type: TABLE DATA; Schema: public; Owner: tickets
--

COPY public.flyway_schema_history (installed_rank, version, description, type, script, checksum, installed_by, installed_on, execution_time, success) FROM stdin;
1	1	tickets corporativos	SQL	V1__tickets_corporativos.sql	1210089019	tickets	2026-12-07 10:40:58.397469	6	t
\.


--
-- Data for Name: legacy_imports; Type: TABLE DATA; Schema: public; Owner: tickets
--

COPY public.legacy_imports (source_sha256, imported_at, owners, tickets, audit_entries) FROM stdin;
98d2b12aefda64d029fbbf9c483320dfe027459726a145815ae33a008a246c90	2026-12-07 09:40:58.541941+00	4	14	14
\.


--
-- Data for Name: principals; Type: TABLE DATA; Schema: public; Owner: tickets
--

COPY public.principals (id, username, issuer, identity_key) FROM stdin;
2483fa8f-81e6-4264-9c6a-8ea55b8439b7	roberto	http://localhost:8081/realms/empresa	roberto
3b05ffbd-fb5d-417a-83df-29e65e90f1b8	ana	http://localhost:8081/realms/empresa	ana
e80cc19a-4a8f-4263-92e8-4333bd741b7d	luis	http://localhost:8081/realms/empresa	luis
f5296858-30a8-4343-b291-742c66efc4f3	marta	\N	\N
\.


--
-- Data for Name: tickets; Type: TABLE DATA; Schema: public; Owner: tickets
--

COPY public.tickets (id, owner_id, merchant, ticket_date, cents, photo) FROM stdin;
0053cd42-9a0b-4d61-851e-81f640ef148d	3b05ffbd-fb5d-417a-83df-29e65e90f1b8	Comida con cliente «La Bodega»	2026-10-15	2390	\N
099ca122-1b16-4060-a228-b15748e0d24c	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	Billete de tren Madrid–Barcelona	2026-12-01	250099	data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==
0c76ea0f-ba1c-4c54-a4c8-3098409331a8	3b05ffbd-fb5d-417a-83df-29e65e90f1b8	Parking (cinco céntimos)	2026-11-30	5	\N
0ddf4fe4-de24-4eef-b32b-f62d8ad1ab36	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	Material de oficina	2026-09-30	4510	\N
49903414-5c57-4410-a37d-164b5e10c7d5	f5296858-30a8-4343-b291-742c66efc4f3	Gasolina (viaje a Zaragoza)	2026-09-12	4275	data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=
4e6ac812-0738-48ff-baf7-e5870f13b6c0	e80cc19a-4a8f-4263-92e8-4333bd741b7d	Cena "Ca l'Àngel" 🍷	2026-11-01	3333	\N
6f731fbf-7574-4176-935e-e2e460a78d30	e80cc19a-4a8f-4263-92e8-4333bd741b7d	Cena "Ca l'Àngel" 🍷	2026-11-01	3334	\N
80a34d86-614f-4294-a1a6-8fc319c9e97c	3b05ffbd-fb5d-417a-83df-29e65e90f1b8	Taxi aeropuerto	2026-10-03	1850	data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==
97ee1bf7-3b3b-44e1-839e-38ce85a18df4	e80cc19a-4a8f-4263-92e8-4333bd741b7d	Peaje AP-7	2026-12-01	99	\N
9939461c-fcf1-45c5-b1ec-6682a9d62977	e80cc19a-4a8f-4263-92e8-4333bd741b7d	Hotel Ñandú Plaza	2026-10-31	12000	data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=
a4b954d2-ba94-432a-9c9d-dcd493e21d87	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	Suscripción mensual	2026-12-05	1999	\N
cb402a1a-f9d8-4dcb-9aa8-193892a378d1	f5296858-30a8-4343-b291-742c66efc4f3	Menú del día	2026-09-13	1640	\N
d6d5ed04-af51-4e0b-8169-5ba12315a820	3b05ffbd-fb5d-417a-83df-29e65e90f1b8	Café y bollería	2026-11-02	1099	\N
f7fd791b-903b-433b-ae14-725c9ab421cb	2483fa8f-81e6-4264-9c6a-8ea55b8439b7	Fotocopia	2026-11-15	1	\N
\.


--
-- Name: audit_id_seq; Type: SEQUENCE SET; Schema: public; Owner: tickets
--

SELECT pg_catalog.setval('public.audit_id_seq', 80, true);


--
-- Name: audit audit_legacy_id_key; Type: CONSTRAINT; Schema: public; Owner: tickets
--

ALTER TABLE ONLY public.audit
    ADD CONSTRAINT audit_legacy_id_key UNIQUE (legacy_id);


--
-- Name: audit audit_pkey; Type: CONSTRAINT; Schema: public; Owner: tickets
--

ALTER TABLE ONLY public.audit
    ADD CONSTRAINT audit_pkey PRIMARY KEY (id);


--
-- Name: flyway_schema_history flyway_schema_history_pk; Type: CONSTRAINT; Schema: public; Owner: tickets
--

ALTER TABLE ONLY public.flyway_schema_history
    ADD CONSTRAINT flyway_schema_history_pk PRIMARY KEY (installed_rank);


--
-- Name: legacy_imports legacy_imports_pkey; Type: CONSTRAINT; Schema: public; Owner: tickets
--

ALTER TABLE ONLY public.legacy_imports
    ADD CONSTRAINT legacy_imports_pkey PRIMARY KEY (source_sha256);


--
-- Name: principals principals_issuer_identity_key_key; Type: CONSTRAINT; Schema: public; Owner: tickets
--

ALTER TABLE ONLY public.principals
    ADD CONSTRAINT principals_issuer_identity_key_key UNIQUE (issuer, identity_key);


--
-- Name: principals principals_pkey; Type: CONSTRAINT; Schema: public; Owner: tickets
--

ALTER TABLE ONLY public.principals
    ADD CONSTRAINT principals_pkey PRIMARY KEY (id);


--
-- Name: tickets tickets_pkey; Type: CONSTRAINT; Schema: public; Owner: tickets
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_pkey PRIMARY KEY (id);


--
-- Name: flyway_schema_history_s_idx; Type: INDEX; Schema: public; Owner: tickets
--

CREATE INDEX flyway_schema_history_s_idx ON public.flyway_schema_history USING btree (success);


--
-- Name: tickets_owner_date; Type: INDEX; Schema: public; Owner: tickets
--

CREATE INDEX tickets_owner_date ON public.tickets USING btree (owner_id, ticket_date);


--
-- Name: tickets tickets_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: tickets
--

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.principals(id);


--
-- PostgreSQL database dump complete
--

\unrestrict HIKx4bkWIPaRnZN6p90i5F7mb5VTXfYWmFNxcayTmPtWzlaGv17iJXuFloyjX2N


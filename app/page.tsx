"use client";

import { BRAND_NAME } from "@/lib/constants";
import {
  KeyOutlined,
  TeamOutlined,
  SafetyOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import { Button, Card, Col, Layout, Row, Space, Typography } from "antd";
import Link from "next/link";

const { Header, Content, Footer } = Layout;

export default function HomePage() {
  return (
    <Layout className="min-h-screen bg-neutral-50">
      <Header className="sticky top-0 z-10 flex items-center justify-between border-b border-neutral-200 bg-white/90 px-6 backdrop-blur">
        <Link href="/" className="text-lg font-semibold text-teal-800">
          {BRAND_NAME}
        </Link>
        <Space>
          <Link href="/login">
            <Button type="text">Sign in</Button>
          </Link>
          <Link href="/register-school">
            <Button type="primary">Get started</Button>
          </Link>
        </Space>
      </Header>

      <Content>
        <section className="mx-auto max-w-5xl px-6 pb-24 pt-16 text-center md:pt-24">
          <Typography.Title level={1} className="!mb-4 !text-4xl md:!text-5xl">
            Streamline your{" "}
            <span className="text-teal-700">school</span> operations
          </Typography.Title>
          <Typography.Paragraph className="mx-auto mb-10 max-w-2xl text-lg text-neutral-600">
            Roles, invites, student records, and approvals — built for principals,
            staff, and families on one secure workspace.
          </Typography.Paragraph>
          <Space size="middle" wrap className="justify-center">
            <Link href="/register-school">
              <Button type="primary" size="large" icon={<ThunderboltOutlined />}>
                Register your school
              </Button>
            </Link>
            <Link href="/register-with-code">
              <Button size="large" icon={<KeyOutlined />}>
                Have an invite code?
              </Button>
            </Link>
          </Space>
        </section>

        <section className="border-t border-neutral-100 bg-white py-16">
          <div className="mx-auto max-w-6xl px-6">
            <Row gutter={[24, 24]}>
              <Col xs={24} md={8}>
                <Card bordered={false} className="h-full shadow-sm">
                  <SafetyOutlined className="mb-3 text-3xl text-teal-600" />
                  <Typography.Title level={4}>Role-based access</Typography.Title>
                  <Typography.Paragraph type="secondary">
                    Granular permissions for principals, teachers, and staff.
                  </Typography.Paragraph>
                </Card>
              </Col>
              <Col xs={24} md={8}>
                <Card bordered={false} className="h-full shadow-sm">
                  <KeyOutlined className="mb-3 text-3xl text-teal-600" />
                  <Typography.Title level={4}>Simple onboarding</Typography.Title>
                  <Typography.Paragraph type="secondary">
                    Invite staff and parents with secure, limited-use codes.
                  </Typography.Paragraph>
                </Card>
              </Col>
              <Col xs={24} md={8}>
                <Card bordered={false} className="h-full shadow-sm">
                  <TeamOutlined className="mb-3 text-3xl text-teal-600" />
                  <Typography.Title level={4}>Student management</Typography.Title>
                  <Typography.Paragraph type="secondary">
                    Keep enrollment and records organized in one directory.
                  </Typography.Paragraph>
                </Card>
              </Col>
            </Row>
          </div>
        </section>
      </Content>

      <Footer className="text-center text-neutral-500">
        {BRAND_NAME} · Platform admin:{" "}
        <Link href="/platform-admin" className="text-teal-700">
          manage schools
        </Link>
      </Footer>
    </Layout>
  );
}

terraform {
  required_version = "~> 1.14.0"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.29.0"
    }
  }

  backend "s3" {
    key                         = "production/terraform.tfstate"
    region                      = "auto"
    skip_credentials_validation = true
    skip_metadata_api_check     = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    skip_s3_checksum            = true
    use_path_style              = true
    use_lockfile                = true
  }
}

variable "account_id" {
  type        = string
  description = "Cloudflare account that owns the production resources."
}

locals {
  database_name = "papernova"
}

data "cloudflare_d1_databases" "existing" {
  account_id = var.account_id
  name       = local.database_name
}

# Adopt a database created before Terraform was introduced.
import {
  for_each = toset([for database in data.cloudflare_d1_databases.existing.result : database.uuid if database.name == local.database_name])
  to       = cloudflare_d1_database.papernova
  id       = "${var.account_id}/${each.value}"
}

resource "cloudflare_d1_database" "papernova" {
  account_id = var.account_id
  name       = local.database_name

  lifecycle {
    prevent_destroy = true
  }
}

output "d1_database_id" {
  value = cloudflare_d1_database.papernova.id
}
